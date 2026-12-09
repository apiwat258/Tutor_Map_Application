import test from "node:test";
import assert from "node:assert/strict";
import { buildStructuredRoadmap } from "../lib/structured-policy.ts";

const exam = (id, passed = false, minutes = 0, passPercent = null) => ({ id, title: id, ready: true, passed, minutes, passPercent, questionCount: 3, attempts: [] });
const lesson = (id, contentDone = false, practiceDone = false, passed = false) => ({ id, position: 1, title: id, goal: "goal", scheduledOn: null, resources: [{ title: "source", url: "https://example.test" }], practice: "practice", contentDone, practiceDone, quiz: exam(`${id}-quiz`, passed) });
const chapter = (id, lessons, finalPassed = false) => ({ id, position: 1, title: id, description: "", goal: "goal", lessons, finalExam: exam(`${id}-final`, finalPassed, 15, 80) });

test("pretest and every learning step gate later lessons and chapter exams", () => {
  const input = [chapter("one", [lesson("a"), lesson("b")]), chapter("two", [lesson("c")])];
  let roadmap = buildStructuredRoadmap(input, false);
  assert.equal(roadmap[0].unlocked, false);
  roadmap = buildStructuredRoadmap(input, true);
  assert.equal(roadmap[0].lessons[0].unlocked, true);
  assert.equal(roadmap[0].lessons[0].quizUnlocked, false);
  assert.equal(roadmap[0].lessons[1].unlocked, false);
  assert.equal(roadmap[0].finalUnlocked, false);
  assert.equal(roadmap[1].unlocked, false);
  input[0].lessons[0] = lesson("a", true, true, true);
  roadmap = buildStructuredRoadmap(input, true);
  assert.equal(roadmap[0].lessons[1].unlocked, true);
  assert.equal(roadmap[0].finalUnlocked, false);
  input[0].lessons[1] = lesson("b", true, true, true);
  roadmap = buildStructuredRoadmap(input, true);
  assert.equal(roadmap[0].finalUnlocked, true);
  assert.equal(roadmap[1].unlocked, false);
  input[0].finalExam.passed = true;
  roadmap = buildStructuredRoadmap(input, true);
  assert.equal(roadmap[0].complete, true);
  assert.equal(roadmap[1].unlocked, true);
});

test("missing activity or untimed final cannot make a chapter complete", () => {
  const input = [chapter("one", [lesson("a", true, true, true)], true), chapter("two", [lesson("b")])];
  input[0].lessons[0].resources = [];
  let roadmap = buildStructuredRoadmap(input, true);
  assert.equal(roadmap[0].lessons[0].configured, false);
  assert.equal(roadmap[1].unlocked, false);
  input[0].lessons[0] = lesson("a", true, true, true);
  input[0].finalExam.minutes = 0;
  roadmap = buildStructuredRoadmap(input, true);
  assert.equal(roadmap[0].finalReady, false);
  assert.equal(roadmap[1].unlocked, false);
});
