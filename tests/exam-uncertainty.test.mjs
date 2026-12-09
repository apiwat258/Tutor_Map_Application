import test from "node:test";
import assert from "node:assert/strict";
import { reconcileUncertaintyChoices, remapUncertaintyAnswers } from "../lib/exam-uncertainty.ts";

const unknown = "ยังไม่รู้ / ยังแยกไม่ออก";
const question = (overrides = {}) => ({
  id: "q1", kind: "single", topic: "Example", prompt: "Choose an example.",
  options: ["A", "B", "C", "D", unknown], answer: 1,
  explanation: "Example explanation.",
  ...overrides,
});
const exam = (questions = [question()], overrides = {}) => ({
  id: "pretest", learnerId: "mark", courseId: "foundation", title: "Example pretest",
  description: "Old instructions", minutes: 0, enforceQuestionTime: false,
  questions, status: "published", ...overrides,
});
const withoutUnknown = (item) => ({ ...item, options: item.options.slice(0, -1) });

function freezeDeep(value) {
  if (value && typeof value === "object") {
    Object.freeze(value);
    Object.values(value).forEach(freezeDeep);
  }
  return value;
}

test("an untimed pretest can remove only the legacy trailing uncertainty choice", () => {
  const snapshot = freezeDeep(exam());
  const live = freezeDeep([withoutUnknown(snapshot.questions[0])]);
  const original = structuredClone(snapshot);
  const { exam: reconciled, removedIndices } = reconcileUncertaintyChoices(snapshot, live, "Use the checkbox for uncertainty.");
  assert.notEqual(reconciled, snapshot);
  assert.deepEqual(removedIndices, { q1: 4 });
  assert.deepEqual(reconciled.questions[0], live[0]);
  assert.equal(reconciled.description, "Use the checkbox for uncertainty.");
  assert.deepEqual(snapshot, original);
  assert.deepEqual(live[0].options, ["A", "B", "C", "D"]);
});

test("legacy unknown selections become unanswered plus the uncertainty checkbox without losing other fields", () => {
  const raw = freezeDeep({
    q1: { selected: 4, guessed: false, selectedMany: [], text: "", note: "A note", timeSeconds: 27, custom: { retained: true } },
    q2: { selected: 2, guessed: true, note: "Unsure but answered", timeSeconds: 10 },
    q3: { selected: 0, guessed: false, timeSeconds: 12 },
    q4: { selected: 4, guessed: false, timeSeconds: 5 },
  });
  const original = structuredClone(raw);
  const mapped = remapUncertaintyAnswers(raw, { q1: 4, q2: 4, q3: 4 });
  assert.deepEqual(mapped.q1, { ...raw.q1, selected: null, guessed: true });
  assert.equal(mapped.q2, raw.q2);
  assert.equal(mapped.q3, raw.q3);
  assert.equal(mapped.q4, raw.q4);
  assert.deepEqual(raw, original);
});

test("question wording, answer keys, IDs, real options and other metadata must remain identical", () => {
  const snapshot = exam([question({ caseStudy: { title: "Case", sections: [{ title: "Context", text: "Original" }] } })]);
  const current = withoutUnknown(snapshot.questions[0]);
  const mismatches = [
    { prompt: "Different wording" },
    { answer: 2 },
    { id: "another-id" },
    { options: ["Changed", "B", "C", "D"] },
    { options: ["B", "A", "C", "D"] },
    { explanation: "Different explanation" },
    { topic: "Another topic" },
    { targetSeconds: 30 },
    { caseStudy: { title: "Case", sections: [{ title: "Context", text: "Changed" }] } },
    { kind: "reading" },
  ];
  for (const patch of mismatches) {
    const result = reconcileUncertaintyChoices(snapshot, [{ ...current, ...patch }], "New instructions");
    assert.equal(result.exam, snapshot, JSON.stringify(patch));
    assert.deepEqual(result.removedIndices, {});
  }
});

test("stable metadata comparison accepts reordered object keys including nested keys", () => {
  const snapshot = exam([question({ caseStudy: { title: "Case", sections: [{ title: "Context", text: "Original" }] } })]);
  const current = Object.fromEntries(Object.entries(withoutUnknown(snapshot.questions[0])).reverse());
  current.caseStudy = { sections: [{ text: "Original", title: "Context" }], title: "Case" };
  const result = reconcileUncertaintyChoices(snapshot, [current]);
  assert.deepEqual(result.removedIndices, { q1: 4 });
  assert.equal(result.exam.description, snapshot.description);
});

test("timed exams and any unsupported choice removal keep the original snapshot", () => {
  const cases = [
    exam([question()], { minutes: 1 }),
    exam([question({ kind: "multiple" })]),
    exam([question({ kind: undefined })]),
    exam([question({ options: ["A", "B", "C", "D", "ยังไม่รู้"] })]),
    exam([question({ options: ["A", "B", "C", "D", `${unknown} `] })]),
    exam([question({ options: ["A", "B", "C", unknown] })]),
    exam([question({ options: ["A", "B", "C", "D", "E", unknown] })]),
  ];
  for (const snapshot of cases) {
    const result = reconcileUncertaintyChoices(snapshot, snapshot.questions.map(withoutUnknown));
    assert.equal(result.exam, snapshot);
    assert.deepEqual(result.removedIndices, {});
  }
  const snapshot = exam();
  for (const options of [["A", "B", "C"], ["A", "B", "C", unknown], snapshot.questions[0].options]) {
    assert.equal(reconcileUncertaintyChoices(snapshot, [{ ...snapshot.questions[0], options }]).exam, snapshot);
  }
});

test("the answer key must be a valid retained choice and cannot name the removed choice", () => {
  for (const answer of [undefined, -1, 4, 5, 1.5, "1"]) {
    const snapshot = exam([question({ answer })]);
    const result = reconcileUncertaintyChoices(snapshot, snapshot.questions.map(withoutUnknown));
    assert.equal(result.exam, snapshot);
    assert.deepEqual(result.removedIndices, {});
  }
});

test("reconciliation and remapping are idempotent and preserve untouched question objects", () => {
  const snapshot = exam([question(), question({ id: "q2", options: ["A", "B", "C", "D"] })]);
  const live = [withoutUnknown(snapshot.questions[0]), snapshot.questions[1]];
  const once = reconcileUncertaintyChoices(snapshot, live);
  assert.equal(once.exam.questions[1], snapshot.questions[1]);
  const twice = reconcileUncertaintyChoices(once.exam, live, "An unrelated description change");
  assert.equal(twice.exam, once.exam);
  assert.deepEqual(twice.removedIndices, {});
  const mapped = remapUncertaintyAnswers({ q1: { selected: 4, guessed: false } }, once.removedIndices);
  assert.equal(remapUncertaintyAnswers(mapped, once.removedIndices), mapped);
  assert.equal(remapUncertaintyAnswers(mapped, {}), mapped);
});

test("ambiguous IDs and malformed answer entries are not reconciled or remapped", () => {
  const snapshot = exam();
  const current = withoutUnknown(snapshot.questions[0]);
  assert.equal(reconcileUncertaintyChoices(snapshot, [current, current]).exam, snapshot);
  const repeatedSnapshot = exam([question(), question()]);
  assert.equal(reconcileUncertaintyChoices(repeatedSnapshot, [current]).exam, repeatedSnapshot);
  const raw = { q1: null, q2: [4], q3: { selected: "4" }, q4: { selected: 3, guessed: true } };
  assert.equal(remapUncertaintyAnswers(raw, { q1: 4, q2: 4, q3: 4, q4: 4, absent: 4 }), raw);
});
