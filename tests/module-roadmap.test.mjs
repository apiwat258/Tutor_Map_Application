import test from "node:test";
import assert from "node:assert/strict";
import { bangkokToday, studyDate } from "../lib/module-roadmap.ts";

test("module dates stay fixed to Bangkok start day across devices", () => {
  assert.equal(bangkokToday(new Date("2026-12-02T18:00:00.000Z")), "2026-12-03");
  assert.equal(studyDate("2026-12-31", 2), "2027-01-01");
});
