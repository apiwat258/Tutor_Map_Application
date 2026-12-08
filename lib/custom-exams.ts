import { grade, isAnswered, normalizeAnswer, type Answer, type Question, type QuestionKind } from "./assessment.ts";

export type CustomExam = {
  id: string;
  learnerId: string;
  courseId: string;
  title: string;
  description: string;
  minutes: number;
  enforceQuestionTime: boolean;
  questions: Question[];
  status: "draft" | "published";
};

const kinds: QuestionKind[] = ["single", "multiple", "reading", "listening", "written", "fill", "order", "match", "hotspot", "screen", "checklist", "paper"];
const text = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";
const list = (value: unknown, maxItems: number, maxLength: number) => Array.isArray(value) ? value.slice(0, maxItems).map((item) => text(item, maxLength)) : [];
const index = (value: unknown) => Number.isInteger(value) && Number(value) >= 0 ? Number(value) : -1;
const indices = (value: unknown, max = 50) => Array.isArray(value) ? value.slice(0, max).map(index) : [];
const coordinate = (value: unknown) => Math.max(0, Math.min(100, Number(value) || 0));
const mediaUrl = (value: unknown) => {
  const url = text(value, 1200);
  return url.startsWith("/") && !url.startsWith("//") || /^https:\/\//i.test(url) ? url : "";
};

export function sanitizeQuestion(raw: unknown): Question {
  const value = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  if (value.kind && !kinds.includes(value.kind as QuestionKind)) throw new Error(`ไม่รู้จักชนิดข้อสอบ ${String(value.kind).slice(0, 40)}`);
  const kind = kinds.includes(value.kind as QuestionKind) ? value.kind as QuestionKind : "single";
  const passages = Array.isArray(value.passages) ? value.passages.slice(0, 8).map((item) => ({ title: text(item?.title, 100), text: text(item?.text, 6000) })) : undefined;
  const caseValue = value.caseStudy && typeof value.caseStudy === "object" ? value.caseStudy as Record<string, unknown> : null;
  const caseStudy = caseValue ? { title: text(caseValue.title, 160), sections: Array.isArray(caseValue.sections) ? caseValue.sections.slice(0, 8).map((item) => ({ title: text(item?.title, 100), text: text(item?.text, 6000) })) : [] } : undefined;
  const screenValue = value.screen && typeof value.screen === "object" ? value.screen as Record<string, unknown> : null;
  const screen = screenValue ? { title: text(screenValue.title, 120), description: text(screenValue.description, 500), fields: Array.isArray(screenValue.fields) ? screenValue.fields.slice(0, 12).map((item) => ({ label: text(item?.label, 120), options: list(item?.options, 12, 250) })) : [] } : undefined;
  const regions = Array.isArray(value.regions) ? value.regions.slice(0, 20).map((item) => ({ label: text(item?.label, 80), x: coordinate(item?.x), y: coordinate(item?.y), width: coordinate(item?.width), height: coordinate(item?.height) })) : undefined;
  return {
    id: text(value.id, 80) || crypto.randomUUID(),
    kind,
    part: text(value.part, 100),
    topic: text(value.topic, 120),
    prompt: text(value.prompt, 3000),
    passage: text(value.passage, 8000) || undefined,
    passages,
    caseStudy,
    screen,
    options: list(value.options, 30, 500),
    answer: index(value.answer),
    answers: indices(value.answers),
    answerText: list(value.answerText, 15, 500),
    items: list(value.items, 30, 300),
    regions,
    audioOnlyOptions: value.audioOnlyOptions === true,
    groupId: text(value.groupId, 80) || undefined,
    section: text(value.section, 80) || undefined,
    sectionMinutes: Number.isInteger(value.sectionMinutes) ? Math.max(0, Math.min(360, Number(value.sectionMinutes))) : undefined,
    explanation: text(value.explanation, 4000),
    rubric: list(value.rubric, 30, 500),
    audioText: text(value.audioText, 6000) || undefined,
    audioUrl: mediaUrl(value.audioUrl) || undefined,
    imageUrl: mediaUrl(value.imageUrl) || undefined,
    targetSeconds: Number.isInteger(value.targetSeconds) ? Math.max(0, Math.min(7200, Number(value.targetSeconds))) : 0,
  };
}

export function sanitizeExam(raw: unknown, id: string, learnerId: string, courseId: string): CustomExam {
  const value = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  if (!Array.isArray(value.questions) || value.questions.length > 500) throw new Error("แบบทดสอบหนึ่งชุดใส่ได้ไม่เกิน 500 ข้อ");
  const questions = value.questions.map(sanitizeQuestion);
  if (new Set(questions.map((question) => question.id)).size !== questions.length) throw new Error("รหัสข้อสอบซ้ำกัน");
  const minutes = Number(value.minutes);
  if (value.minutes !== 0 && (!Number.isInteger(minutes) || minutes < 1 || minutes > 360)) {
    throw new Error("เวลารวมต้องเป็น 0–360 นาที (0 คือไม่จับเวลา)");
  }
  return { id, learnerId, courseId, title: text(value.title, 160), description: text(value.description, 1000), minutes, enforceQuestionTime: minutes > 0 && value.enforceQuestionTime === true, questions, status: value.status === "published" ? "published" : "draft" };
}

export function publishErrors(exam: CustomExam): string[] {
  const errors: string[] = [];
  if (!exam.title) errors.push("กรอกชื่อแบบทดสอบ");
  if (!exam.questions.length) errors.push("เพิ่มอย่างน้อย 1 ข้อ");
  exam.questions.forEach((question, position) => {
    const name = `ข้อ ${position + 1}`;
    const options = question.options ?? [];
    const answers = question.answers ?? [];
    const kind = question.kind ?? "single";
    if (!question.topic || !question.prompt) errors.push(`${name}: กรอกหัวข้อและคำถาม`);
    if (exam.minutes > 0 && (!question.targetSeconds || question.targetSeconds < 1)) errors.push(`${name}: กำหนดเวลารายข้อ`);
    if (["single", "multiple", "reading", "listening", "order", "match", "checklist"].includes(kind) && (options.length < 2 || options.some((option) => !option))) errors.push(`${name}: ใส่ตัวเลือกอย่างน้อย 2 ข้อให้ครบ`);
    if (["single", "reading", "listening"].includes(kind) && (question.answer === undefined || question.answer < 0 || question.answer >= options.length)) errors.push(`${name}: เลือกคำตอบที่ถูก`);
    if (kind === "multiple" && (!answers.length || answers.some((answer) => answer < 0 || answer >= options.length))) errors.push(`${name}: เลือกคำตอบที่ถูกอย่างน้อยหนึ่งข้อ`);
    if (kind === "order" && (answers.length !== options.length || new Set(answers).size !== options.length || answers.some((answer) => answer < 0 || answer >= options.length))) errors.push(`${name}: เรียงลำดับคำตอบให้ครบ`);
    if (kind === "match" && (!question.items?.length || question.items.some((item) => !item) || answers.length !== question.items.length || answers.some((answer) => answer < 0 || answer >= options.length))) errors.push(`${name}: จับคู่ทุกแถวให้ครบ`);
    if (kind === "hotspot" && (!question.imageUrl || !question.regions?.length || question.regions.some((region) => !region.label || region.width < 1 || region.height < 1 || region.x + region.width > 100 || region.y + region.height > 100) || question.answer === undefined || question.answer < 0 || question.answer >= question.regions.length)) errors.push(`${name}: เพิ่มภาพ วาดพื้นที่ และเลือกพื้นที่คำตอบ`);
    if (kind === "screen" && (!question.screen?.title || !question.screen.fields.length || question.screen.fields.some((field) => !field.label || field.options.length < 2 || field.options.some((option) => !option)) || answers.length !== question.screen.fields.length || answers.some((answer, index) => answer < 0 || answer >= (question.screen?.fields[index]?.options.length ?? 0)))) errors.push(`${name}: กรอกหน้าจอและคำตอบแต่ละช่องให้ครบ`);
    if (kind === "fill" && !question.answerText?.some(Boolean)) errors.push(`${name}: ใส่คำตอบที่ยอมรับ`);
    if (kind === "reading" && !question.passage && !question.passages?.some((passage) => passage.text)) errors.push(`${name}: ใส่บทอ่านหรือเอกสารประกอบ`);
    if (kind === "listening" && !question.audioText && !question.audioUrl) errors.push(`${name}: ใส่บทพูดหรืออัปโหลดเสียง`);
    if ((kind === "written" || kind === "paper" || kind === "checklist") && !question.rubric?.some(Boolean)) errors.push(`${name}: ใส่เกณฑ์ตรวจทาน`);
  });
  return errors;
}

export function publicExam(exam: CustomExam) {
  return { ...exam, questions: exam.questions.map(({ answer, answers, answerText, explanation, rubric, ...question }) => question) };
}

export function summarizeExam(exam: CustomExam, rawAnswers: Record<string, unknown>, elapsedSeconds: number) {
  const answers: Record<string, Answer> = {};
  const details = exam.questions.map((question) => {
    const answer = normalizeAnswer(question, rawAnswers[question.id]);
    answers[question.id] = answer;
    const skipped = !isAnswered(question, answer);
    return { ...question, selected: answer.selected, selectedMany: answer.selectedMany, text: answer.text, guessed: answer.guessed, note: answer.note, timeSeconds: answer.timeSeconds, correct: grade(question, answer), skipped, hasAttachment: false, manualFeedback: "", reviewedAt: null as string | null };
  });
  const auto = details.filter((detail) => detail.correct !== null);
  const weakTopics = [...new Set(details.filter((detail) => detail.skipped || detail.guessed || detail.correct !== true).map((detail) => detail.topic))];
  return { answers, result: { examId: exam.id, title: exam.title, total: details.length, answered: details.filter((detail) => !detail.skipped).length, correct: auto.filter((detail) => detail.correct).length, autoTotal: auto.length, pendingReview: details.filter((detail) => detail.correct === null && !detail.skipped).length, elapsedSeconds, weakTopics, details } };
}
