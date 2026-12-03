import test from "node:test";
import assert from "node:assert/strict";
import { deckForCourse, examCardFront, scheduleReview } from "../lib/flashcards.ts";

test("a forgotten card returns in ten minutes while a remembered card waits a day", () => {
  const now = new Date("2026-12-03T10:00:00.000Z");
  const state = { intervalDays: 0, ease: 250, repetitions: 0, lapses: 0 };
  const again = scheduleReview(state, "again", now);
  const good = scheduleReview(state, "good", now);
  assert.equal(again.dueAt, "2026-12-03T10:10:00.000Z");
  assert.equal(again.lapses, 1);
  assert.equal(good.dueAt, "2026-12-04T10:00:00.000Z");
  assert.equal(good.repetitions, 1);
});

test("review intervals grow and course variants map to one deck", () => {
  const first = scheduleReview({ intervalDays: 0, ease: 250, repetitions: 0, lapses: 0 }, "good", new Date("2026-12-03T00:00:00.000Z"));
  const second = scheduleReview(first, "good", new Date(first.dueAt));
  assert.equal(second.intervalDays, 3);
  assert.equal(deckForCourse("hsk4_formats"), "hsk4");
  assert.equal(deckForCourse("toeic_formats"), "toeic");
});

test("exam cards retain matching choices and skip image-only questions", () => {
  const front = examCardFront({ kind: "match", prompt: "จับคู่ตัวอย่าง", items: ["ไฟล์ภาพ", "ตาราง"], options: ["Unstructured", "Structured"] });
  assert.match(front, /ไฟล์ภาพ/);
  assert.match(front, /Structured/);
  assert.equal(examCardFront({ kind: "hotspot", prompt: "คลิกส่วนที่ถูก", imageUrl: "/exam/data-flow.svg" }), null);
});
