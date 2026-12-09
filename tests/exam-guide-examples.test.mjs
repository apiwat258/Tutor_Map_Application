import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseQuestionImport } from "../lib/custom-import.ts";
import { publishErrors, sanitizeExam } from "../lib/custom-exams.ts";

const guide = readFileSync(new URL("../docs/EXAM_GUIDE_TH.md", import.meta.url), "utf8");
const snippets = (language) => [...guide.matchAll(new RegExp(`\\x60{3}${language}\\r?\\n([\\s\\S]*?)\\r?\\n\\x60{3}`, "g"))].map((match) => match[1]);
const asExam = (questions) => sanitizeExam({ title: "ตัวอย่างในคู่มือ", minutes: 0, questions }, "guide-example", "mark", "guide-module");

test("คู่มือ JSON examples import and satisfy publish rules for every question kind", () => {
  const examples = snippets("json");
  assert.equal(examples.length, 3);
  const questions = examples.slice(0, 2).flatMap((example) => parseQuestionImport(example, "guide.json"));
  assert.equal(questions.length, 12);
  assert.deepEqual(new Set(questions.map((question) => question.kind)), new Set([
    "single", "multiple", "reading", "listening", "fill", "order", "match", "screen", "hotspot", "written", "paper", "checklist",
  ]));
  assert.deepEqual(publishErrors(asExam(questions)), []);
});

test("คู่มือ CSV example imports and uses the documented answer indexing", () => {
  const examples = snippets("csv");
  assert.equal(examples.length, 1);
  const questions = parseQuestionImport(examples[0], "guide.csv");
  assert.deepEqual(publishErrors(asExam(questions)), []);
  assert.equal(questions[0].answer, 0);
  assert.deepEqual(questions[1].answers, [0, 2]);
  assert.deepEqual(questions[2].answerText, ["银行", "銀行"]);
});

test("คู่มือ save_exam example is an untimed pretest with a publishable stable question", () => {
  const payload = JSON.parse(snippets("json")[2]);
  assert.equal(payload.dayId, null);
  assert.equal(payload.passPercent, null);
  assert.equal(payload.exam.minutes, 0);
  const exam = sanitizeExam(payload.exam, payload.id, payload.learnerId, payload.moduleId);
  assert.equal(exam.questions[0].id, "hsk4-demo-q01");
  assert.deepEqual(publishErrors(exam), []);
});
