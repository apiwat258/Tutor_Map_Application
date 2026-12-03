import test from "node:test";
import assert from "node:assert/strict";
import { grade, isAnswered, normalizeAnswer } from "../lib/assessment.ts";

test("hotspot answer survives server normalization without text options", () => {
  const question = { id: "hotspot", kind: "hotspot", topic: "diagram", prompt: "pick", regions: [{ label: "A" }, { label: "B" }], answer: 1, explanation: "B" };
  const answer = normalizeAnswer(question, { selected: 1 });
  assert.equal(answer.selected, 1);
  assert.equal(isAnswered(question, answer), true);
  assert.equal(grade(question, answer), true);
});

test("match keeps one answer for each row and grades the full mapping", () => {
  const question = { id: "match", kind: "match", topic: "data", prompt: "match", items: ["CSV", "JSON", "photo"], options: ["structured", "semi", "unstructured"], answers: [0, 1, 2], explanation: "mapping" };
  const answer = normalizeAnswer(question, { selectedMany: [0, 1, 2] });
  assert.deepEqual(answer.selectedMany, [0, 1, 2]);
  assert.equal(grade(question, answer), true);
  assert.equal(grade(question, normalizeAnswer(question, { selectedMany: [0, -1, 2] })), false);
});

test("paper and checklist remain pending manual review", () => {
  const paper = { id: "paper", kind: "paper", topic: "writing", prompt: "write", explanation: "manual" };
  const checklist = { id: "osce", kind: "checklist", topic: "skills", prompt: "practice", options: ["introduce", "explain"], explanation: "manual" };
  assert.equal(grade(paper, normalizeAnswer(paper, { text: "paper" })), null);
  assert.equal(grade(checklist, normalizeAnswer(checklist, { selectedMany: [0] })), null);
});

test("interactive screen validates each field and requires a complete answer", () => {
  const question = { id: "screen", kind: "screen", topic: "Azure storage", prompt: "configure", screen: { title: "Storage setup", fields: [{ label: "Images", options: ["Blob", "SQL"] }, { label: "Orders", options: ["Files", "SQL"] }] }, answers: [0, 1], explanation: "Blob and SQL" };
  const partial = normalizeAnswer(question, { selectedMany: [0, -1] });
  assert.equal(isAnswered(question, partial), false);
  assert.equal(grade(question, partial), false);
  const complete = normalizeAnswer(question, { selectedMany: [0, 1] });
  assert.equal(isAnswered(question, complete), true);
  assert.equal(grade(question, complete), true);
  assert.deepEqual(normalizeAnswer(question, { selectedMany: [7, 1] }).selectedMany, [-1, 1]);
});

test("ordering and matching stay incomplete until all targets are filled", () => {
  const order = { id: "order", kind: "order", topic: "flow", prompt: "order", options: ["a", "b", "c"], answers: [1, 0, 2], explanation: "flow" };
  const match = { id: "match", kind: "match", topic: "flow", prompt: "match", items: ["a", "b"], options: ["one", "two"], answers: [0, 1], explanation: "mapping" };
  assert.equal(isAnswered(order, normalizeAnswer(order, { selectedMany: [1, 0] })), false);
  assert.equal(isAnswered(match, normalizeAnswer(match, { selectedMany: [0, -1] })), false);
});
