import test from "node:test";
import assert from "node:assert/strict";
import { parseCsv, parseQuestionImport, csvTemplate } from "../lib/custom-import.ts";
import { publicExam, publishErrors, sanitizeExam, summarizeExam } from "../lib/custom-exams.ts";

test("CSV import handles quoted commas and a spreadsheet template", () => {
  assert.deepEqual(parseCsv('prompt,explanation\n"One, two","A ""quoted"" answer"\n')[1], ["One, two", 'A "quoted" answer']);
  const [question] = parseQuestionImport(csvTemplate, "questions.csv");
  assert.equal(question.kind, "single");
  assert.equal(question.answer, 0);
  assert.equal(question.options.length, 3);
  assert.equal(question.targetSeconds, 60);
});

test("builder validates a complete exam and hides keys before an attempt", () => {
  const exam = sanitizeExam({ title: "DP-900 ชุดทดลอง", minutes: 10, enforceQuestionTime: true, questions: [
    { id: "q1", kind: "single", topic: "ชนิดข้อมูล", prompt: "อะไรเป็น structured?", options: ["ตาราง", "เสียง"], answer: 0, explanation: "ตารางมีคอลัมน์", targetSeconds: 60 },
    { id: "q2", kind: "written", topic: "เหตุผล", prompt: "อธิบาย", rubric: ["อธิบายชัด"], explanation: "ตรวจด้วยคน", targetSeconds: 120 },
  ] }, "exam", "mark", "dp900");
  assert.deepEqual(publishErrors(exam), []);
  const publicQuestion = publicExam(exam).questions[0];
  assert.equal("answer" in publicQuestion, false);
  assert.equal("explanation" in publicQuestion, false);
  const { result } = summarizeExam(exam, { q1: { selected: 0, timeSeconds: 33 }, q2: { text: "ตัวอย่าง", timeSeconds: 80, guessed: true } }, 113);
  assert.equal(result.correct, 1);
  assert.equal(result.autoTotal, 1);
  assert.equal(result.pendingReview, 1);
  assert.deepEqual(result.weakTopics, ["เหตุผล"]);
});

test("publish rejects incomplete advanced questions while keeping drafts editable", () => {
  const exam = sanitizeExam({ title: "Draft", minutes: 15, questions: [
    { id: "hot", kind: "hotspot", topic: "ภาพ", prompt: "ชี้ตำแหน่ง", targetSeconds: 60 },
    { id: "screen", kind: "screen", topic: "หน้าจอ", prompt: "ตั้งค่า", screen: { title: "Settings", fields: [{ label: "Type", options: ["A", "B"] }] }, answers: [-1], targetSeconds: 60 },
  ] }, "exam", "mark", "dp900");
  assert.equal(exam.questions.length, 2);
  assert.ok(publishErrors(exam).some((error) => error.includes("ภาพ")));
  assert.ok(publishErrors(exam).some((error) => error.includes("หน้าจอ")));
  assert.throws(() => sanitizeExam({ title: "Bad", minutes: -1, questions: [] }, "exam", "mark", "dp900"));
});

test("untimed exams can publish with no question time limits", () => {
  const input = {
    title: "HSK 4", minutes: 0, enforceQuestionTime: true,
    questions: [{ id: "q1", topic: "อ่าน", prompt: "选答案", options: ["A", "B"], answer: 0 }],
  };
  const exam = sanitizeExam(input, "exam", "sister", "hsk4");
  assert.equal(publicExam(exam).minutes, 0);
  assert.equal(publicExam(exam).enforceQuestionTime, false);
  assert.deepEqual(publishErrors(exam), []);
  assert.ok(publishErrors(sanitizeExam({ ...input, minutes: 15 }, "exam", "sister", "hsk4")).some((error) => error.includes("กำหนดเวลารายข้อ")));
});

test("JSON import preserves advanced formats and assigns fresh IDs", () => {
  const [question] = parseQuestionImport(JSON.stringify({ questions: [{ id: "old", kind: "screen", topic: "Data", prompt: "Select", screen: { title: "UI", fields: [{ label: "Store", options: ["Blob", "SQL"] }] }, answers: [0], explanation: "Blob", targetSeconds: 90 }] }), "questions.json");
  assert.notEqual(question.id, "old");
  assert.equal(question.screen?.fields[0].options[0], "Blob");
  assert.deepEqual(question.answers, [0]);
});
