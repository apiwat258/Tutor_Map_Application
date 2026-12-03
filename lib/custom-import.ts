import { sanitizeQuestion } from "./custom-exams.ts";
import type { Question } from "./assessment";

export const csvHeaders = ["kind", "topic", "part", "prompt", "options", "correct", "explanation", "seconds", "passage", "audio_text", "image_url", "audio_url", "items", "rubric", "case_json", "passages_json", "screen_json", "regions_json"];
export const csvTemplate = '\uFEFF' + csvHeaders.join(",") + '\n' + 'single,ชนิดข้อมูล,DP-900,ตารางที่มีคอลัมน์เหมือนกันเป็นข้อมูลแบบใด?,Structured|Semi-structured|Unstructured,A,ข้อมูลมีโครงสร้างชัด,60,,,,,,,,,,\n';

export function parseCsv(source: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char === '"') {
      if (quoted && source[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (char === "," && !quoted) { row.push(field); field = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && source[i + 1] === "\n") i++;
      row.push(field); if (row.some((value) => value.trim())) rows.push(row); row = []; field = "";
    } else field += char;
  }
  if (quoted) throw new Error("ไฟล์ CSV มีเครื่องหมายอัญประกาศไม่ครบ");
  row.push(field); if (row.some((value) => value.trim())) rows.push(row);
  return rows;
}

function jsonCell(value: string, name: string) {
  if (!value.trim()) return undefined;
  try { return JSON.parse(value) as unknown; }
  catch { throw new Error(`ช่อง ${name} ต้องเป็น JSON ที่ถูกต้อง`); }
}

function answerIndex(value: string): number {
  const trimmed = value.trim().toUpperCase();
  if (/^[A-Z]$/.test(trimmed)) return trimmed.charCodeAt(0) - 65;
  const number = Number(trimmed);
  return Number.isInteger(number) && number >= 1 ? number - 1 : -1;
}

export function parseQuestionImport(source: string, filename: string): Question[] {
  if (filename.toLowerCase().endsWith(".json")) {
    let value: unknown;
    try { value = JSON.parse(source); } catch { throw new Error("ไฟล์ JSON อ่านไม่ได้"); }
    const items = Array.isArray(value) ? value : value && typeof value === "object" && Array.isArray((value as { questions?: unknown }).questions) ? (value as { questions: unknown[] }).questions : null;
    if (!items) throw new Error("JSON ต้องเป็นรายการข้อสอบหรือมีช่อง questions");
    if (items.length > 500) throw new Error("นำเข้าได้ไม่เกิน 500 ข้อต่อครั้ง");
    return items.map((item) => sanitizeQuestion({ ...(item && typeof item === "object" ? item : {}), id: crypto.randomUUID() }));
  }
  const rows = parseCsv(source.replace(/^\uFEFF/, ""));
  if (rows.length < 2) throw new Error("CSV ต้องมีหัวตารางและอย่างน้อย 1 ข้อ");
  if (rows.length > 501) throw new Error("นำเข้าได้ไม่เกิน 500 ข้อต่อครั้ง");
  const headers = rows[0].map((value) => value.trim().toLowerCase());
  for (const required of ["kind", "topic", "prompt", "seconds"]) if (!headers.includes(required)) throw new Error(`CSV ไม่มีคอลัมน์ ${required}`);
  return rows.slice(1).map((row, rowIndex) => {
    const get = (name: string) => row[headers.indexOf(name)]?.trim() ?? "";
    const kind = get("kind") || "single";
    const correct = get("correct");
    const answerParts = correct.split("|").filter(Boolean);
    const raw = {
      id: crypto.randomUUID(), kind, topic: get("topic"), part: get("part"), prompt: get("prompt"),
      options: get("options").split("|").filter(Boolean),
      answer: answerIndex(correct), answers: answerParts.map(answerIndex),
      answerText: kind === "fill" ? answerParts : [],
      explanation: get("explanation"), targetSeconds: Number(get("seconds")), passage: get("passage"),
      audioText: get("audio_text"), imageUrl: get("image_url"), audioUrl: get("audio_url"),
      items: get("items").split("|").filter(Boolean), rubric: get("rubric").split("|").filter(Boolean),
      caseStudy: jsonCell(get("case_json"), "case_json"), passages: jsonCell(get("passages_json"), "passages_json"),
      screen: jsonCell(get("screen_json"), "screen_json"), regions: jsonCell(get("regions_json"), "regions_json"),
    };
    const question = sanitizeQuestion(raw);
    if (!question.prompt) throw new Error(`CSV แถว ${rowIndex + 2} ไม่มีคำถาม`);
    return question;
  });
}
