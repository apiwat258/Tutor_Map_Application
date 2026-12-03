import test from "node:test";
import assert from "node:assert/strict";
import { withReviewQuestions } from "../lib/adaptive.ts";
import { ankiRows, ankiTsv } from "../lib/anki-export.ts";
import { topicResults } from "../lib/result-insights.ts";

test("the next quiz appends missed questions and adjusts its timer", () => {
  const prior = { questions: [
    { id: "d1q1", prompt: "ข้อมูลตารางคืออะไร?", topic: "ชนิดข้อมูล", options: ["A", "B"], answer: 0, explanation: "A" },
    { id: "d1q2", prompt: "JSON คืออะไร?", topic: "ชนิดข้อมูล", options: ["A", "B"], answer: 1, explanation: "B" },
    { id: "d1q3", prompt: "งานวิเคราะห์คืออะไร?", topic: "Workload", options: ["A", "B"], answer: 1, explanation: "B" },
  ] };
  const planned = { quizMinutes: 10, questions: [{ id: "d2q1" }, { id: "d2q2" }, { id: "d2q3" }, { id: "d2q4" }] };
  const result = { details: [
    { id: "d1q1", correct: false, skipped: false, guessed: false },
    { id: "d1q2", correct: false, skipped: true, guessed: false },
    { id: "d1q3", correct: true, skipped: false, guessed: true },
  ] };
  const next = withReviewQuestions(planned, prior, result);
  assert.equal(next.questions.length, 6);
  assert.equal(next.quizMinutes, 14);
  assert.deepEqual(next.questions.slice(-2).map((question) => question.id), ["review:d1q1", "review:d1q3"]);
  assert.equal(next.questions.at(-1).part, "ทวนจากวันก่อน");
  assert.equal(withReviewQuestions(planned, prior, result, true).questions.length, 4);
});

test("Anki text export includes weak text questions and skips media-only cards", () => {
  const details = [
    { id: "1", topic: "ชนิดข้อมูล", prompt: 'ไฟล์ "JSON" เป็นอะไร?\nเลือกหนึ่งข้อ', options: ["Structured", "Semi-structured"], answer: 1, correct: false, skipped: false, guessed: true, note: "เดาว่าเป็นตาราง", explanation: "JSON มีโครงสร้างยืดหยุ่น" },
    { id: "2", topic: "ภาพ", prompt: "ดูภาพแล้วตอบ", imageUrl: "https://example.com/image.png", options: ["A", "B"], answer: 0, correct: false, skipped: false, guessed: false, explanation: "ต้องดูภาพ" },
    { id: "3", topic: "ชนิดข้อมูล", prompt: "ตอบถูก", options: ["A", "B"], answer: 0, correct: true, skipped: false, guessed: false, explanation: "ถูก" },
  ];
  assert.equal(ankiRows(details).length, 1);
  const file = ankiTsv(details);
  assert.match(file, /^#separator:Tab\n#html:false\n#columns:Front\tBack\n/);
  assert.match(file, /""JSON""/);
  assert.match(file, /คำตอบ: Semi-structured/);
  assert.match(file, /โน้ตของฉัน: เดาว่าเป็นตาราง/);
  assert.doesNotMatch(file, /ดูภาพแล้วตอบ|ตอบถูก/);
});

test("topic summary puts weak areas first and keeps uncertainty visible", () => {
  const rows = topicResults([
    { topic: "Workload", correct: true, skipped: false, guessed: false, timeSeconds: 20 },
    { topic: "ชนิดข้อมูล", correct: false, skipped: false, guessed: true, timeSeconds: 70 },
    { topic: "ชนิดข้อมูล", correct: true, skipped: false, guessed: false, timeSeconds: 30 },
  ]);
  assert.equal(rows[0].topic, "ชนิดข้อมูล");
  assert.deepEqual({ correct: rows[0].correct, graded: rows[0].graded, uncertain: rows[0].uncertain, seconds: rows[0].seconds }, { correct: 1, graded: 2, uncertain: 1, seconds: 100 });
});

test("Anki keeps case and multi-document context and skips interactive screens", () => {
  const rows = ankiRows([
    { id: "case", topic: "Data", kind: "single", caseStudy: { title: "Shop", sections: [{ title: "Need", text: "Related orders" }] }, prompt: "Which store?", options: ["SQL", "Audio"], answer: 0, correct: false, skipped: false, guessed: false, explanation: "Relationships" },
    { id: "docs", topic: "Reading", kind: "reading", passages: [{ title: "Email", text: "Meeting at two" }, { title: "Schedule", text: "Sent at eleven" }], prompt: "When sent?", options: ["Eleven", "Two"], answer: 0, correct: false, skipped: false, guessed: false, explanation: "Schedule" },
    { id: "screen", topic: "Data", kind: "screen", prompt: "Configure", options: [], answers: [0], correct: false, skipped: false, guessed: false, explanation: "Interactive" },
  ]);
  assert.equal(rows.length, 2);
  assert.match(rows[0].front, /Related orders/);
  assert.match(rows[1].front, /Meeting at two.*Sent at eleven/);
});
