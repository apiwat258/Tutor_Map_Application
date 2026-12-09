import test from "node:test";
import assert from "node:assert/strict";
import { answersAtDeadline, examTiming } from "../lib/exam-timing.ts";

test("timed exams use server time and stop at the deadline", () => {
  const start = "2030-01-01T00:00:00.000Z";
  const now = Date.parse(start);
  assert.deepEqual(examTiming(1, start, now + 59_999), { expired: false, elapsedSeconds: 59 });
  assert.deepEqual(examTiming(1, start, now + 60_000), { expired: true, elapsedSeconds: 60 });
  assert.deepEqual(examTiming(1, start, now + 120_000), { expired: true, elapsedSeconds: 60 });
  assert.deepEqual(examTiming(0, start, now + 120_000), { expired: false, elapsedSeconds: 0 });
  assert.throws(() => examTiming(1, "invalid", now));
});

test("after expiry submission keeps the last server-saved answer", () => {
  const saved = { q: { selected: 0 } };
  const incoming = { q: { selected: 1 } };
  assert.equal(answersAtDeadline(false, incoming, saved), incoming);
  assert.equal(answersAtDeadline(true, incoming, saved), saved);
});
