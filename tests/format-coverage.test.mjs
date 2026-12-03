import test from "node:test";
import assert from "node:assert/strict";
import { formatLessons } from "../lib/format-content.ts";

test("all four exam demos cover their supported response formats", () => {
  const kinds = (course) => new Set(formatLessons[course][0].questions.map((question) => question.kind));
  for (const kind of ["single", "multiple", "order", "match", "hotspot", "screen"]) assert.ok(kinds("dp900_formats").has(kind), `DP-900 ${kind}`);
  for (const kind of ["listening", "reading", "order", "paper"]) assert.ok(kinds("hsk4_formats").has(kind), `HSK ${kind}`);
  for (const kind of ["single", "reading", "written", "checklist"]) assert.ok(kinds("nl_formats").has(kind), `NL ${kind}`);
  const toeicParts = new Set(formatLessons.toeic_formats[0].questions.map((question) => Number(question.part?.match(/Part (\d)/)?.[1])));
  for (let part = 1; part <= 7; part++) assert.ok(toeicParts.has(part), `TOEIC Part ${part}`);
  assert.ok(formatLessons.toeic_formats[0].questions.some((question) => question.passages?.length > 1), "TOEIC multi-passage");
  assert.ok(formatLessons.nl_formats[0].questions.some((question) => question.part?.includes("Long case")), "NL Long case");
});

test("every demo question has a unique ID and enough data for its response", () => {
  for (const [course, lessons] of Object.entries(formatLessons)) {
    for (const lesson of lessons) {
      const ids = lesson.questions.map((question) => question.id);
      assert.equal(new Set(ids).size, ids.length, `${course} duplicate IDs`);
      for (const question of lesson.questions) {
        assert.ok(question.prompt && question.explanation, `${course} ${question.id} prompt/explanation`);
        if (question.kind === "screen") assert.equal(question.screen?.fields.length, question.answers?.length, `${course} ${question.id} fields`);
        if (question.kind === "match") assert.equal(question.items?.length, question.answers?.length, `${course} ${question.id} matches`);
        if (question.kind === "order") assert.equal(question.options?.length, question.answers?.length, `${course} ${question.id} sequence`);
        if (question.kind === "hotspot") assert.ok(question.imageUrl && question.regions?.length, `${course} ${question.id} image regions`);
      }
    }
  }
});
