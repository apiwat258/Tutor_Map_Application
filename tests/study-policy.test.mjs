import test from "node:test";
import assert from "node:assert/strict";
import { emptyAnswer } from "../lib/assessment.ts";
import { pretestComplete, resultPercent, satisfiesExam } from "../lib/study-policy.ts";

test("pretest requires an answer or an explicit uncertainty mark on every question", () => {
  const questions = [{ id: "a", kind: "single" }, { id: "b", kind: "single" }];
  assert.equal(pretestComplete(questions, { a: { ...emptyAnswer(), selected: 0 } }), false);
  assert.equal(pretestComplete(questions, { a: { ...emptyAnswer(), selected: 0 }, b: { ...emptyAnswer(), guessed: true } }), true);
  assert.equal(pretestComplete(questions, { a: { ...emptyAnswer(), guessed: true }, b: { ...emptyAnswer(), guessed: true } }), true);
});

test("threshold scores wait for manual review and include skipped questions", () => {
  const result = { total: 2, pendingReview: 1, details: [{ correct: true }, { correct: null }] };
  assert.equal(resultPercent(result), null);
  assert.equal(satisfiesExam(result, 50), false);
  assert.equal(satisfiesExam(result, null), true);
  result.pendingReview = 0;
  result.details[1].correct = false;
  assert.equal(resultPercent(result), 50);
  assert.equal(satisfiesExam(result, 50), true);
  assert.equal(satisfiesExam(result, 60), false);
  const nearThreshold = { total: 3, pendingReview: 0, details: [{ correct: true }, { correct: true }, { correct: false }] };
  assert.equal(resultPercent(nearThreshold), 66.7);
  assert.equal(satisfiesExam(nearThreshold, 67), false);
});
