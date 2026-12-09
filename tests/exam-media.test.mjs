import assert from "node:assert/strict";
import test from "node:test";
import { addMatchingAudio } from "../lib/exam-media.ts";

const question = { id: "q1", kind: "listening", topic: "Listening", prompt: "Choose a response", options: ["A", "B", "C"], answer: 1, explanation: "Original key", audioText: "When is the meeting?" };
const snapshot = { id: "exam", learnerId: "mark", courseId: "toeic", title: "Baseline", description: "Started exam", minutes: 0, enforceQuestionTime: false, status: "published", questions: [question, { ...question, id: "q2" }] };

test("an untimed active snapshot can receive a recording without changing questions or grading", () => {
  const before = JSON.stringify(snapshot);
  const result = addMatchingAudio(snapshot, [{ ...question, prompt: "Changed live wording", answer: 0, explanation: "Changed live key", audioUrl: "/toeic/pretest/p2-01.mp3" }]);
  assert.equal(result.questions[0].audioUrl, "/toeic/pretest/p2-01.mp3");
  const { audioUrl, ...preserved } = result.questions[0];
  assert.deepEqual(preserved, question);
  assert.deepEqual(result.questions.map(({ id }) => id), ["q1", "q2"]);
  assert.equal(result.questions[1], snapshot.questions[1]);
  assert.equal(result.minutes, 0);
  assert.equal(JSON.stringify(snapshot), before);
});

test("a recording for changed spoken text or a different ID is never attached", () => {
  assert.equal(addMatchingAudio(snapshot, [{ ...question, audioText: "Where is the meeting?", audioUrl: "/different.mp3" }]), snapshot);
  assert.equal(addMatchingAudio(snapshot, [{ ...question, id: "different-id", audioUrl: "/different.mp3" }]), snapshot);
});

test("an improved recording replaces only the audio URL for the same spoken text", () => {
  const existing = { ...snapshot, questions: [{ ...question, audioUrl: "/original.mp3" }] };
  const improved = addMatchingAudio(existing, [{ ...question, audioUrl: "/replacement.mp3" }]);
  assert.deepEqual(improved.questions[0], { ...existing.questions[0], audioUrl: "/replacement.mp3" });
  assert.equal(existing.questions[0].audioUrl, "/original.mp3");
  assert.equal(addMatchingAudio(existing, [{ ...question, audioUrl: "/original.mp3" }]), existing);
});

test("an existing recording is kept if the live transcript changed or its recording is missing", () => {
  const existing = { ...snapshot, questions: [{ ...question, audioUrl: "/original.mp3" }] };
  assert.equal(addMatchingAudio(existing, [{ ...question, audioText: "Changed spoken content", audioUrl: "/replacement.mp3" }]), existing);
  assert.equal(addMatchingAudio(existing, [question]), existing);
});

test("missing spoken text is not enough evidence to attach a new recording", () => {
  const missing = { ...snapshot, questions: [{ ...question, audioText: undefined }] };
  assert.equal(addMatchingAudio(missing, [{ ...question, audioText: undefined, audioUrl: "/unknown.mp3" }]), missing);
  assert.equal(addMatchingAudio(snapshot, []), snapshot);
});
