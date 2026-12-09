import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { customExamAttempts, customExams } from "@/db/schema";
import { isAuthorized, siteLearnerId } from "@/lib/auth";
import { normalizeAnswer, type Answer } from "@/lib/assessment";
import { publicExam, summarizeExam, type CustomExam } from "@/lib/custom-exams";
import { examAccess, saveExamPass } from "@/lib/study";
import { pretestComplete } from "@/lib/study-policy";
import { addMatchingAudio } from "@/lib/exam-media";
import { reconcileUncertaintyChoices, remapUncertaintyAnswers } from "@/lib/exam-uncertainty";
import { answersAtDeadline, examTiming } from "@/lib/exam-timing";

export const dynamic = "force-dynamic";

const parse = <T,>(value: string | null, fallback: T): T => { try { return value ? JSON.parse(value) as T : fallback; } catch { return fallback; } };
const noStore = { "Cache-Control": "no-store" };

type AttemptRow = typeof customExamAttempts.$inferSelect;

async function resumeExam(row: AttemptRow, exam: CustomExam, pretest: boolean) {
  const unchanged = { exam, removedIndices: {} as Record<string, number> };
  if (row.status === "completed") return unchanged;
  const [current] = await getDb().select({ minutes: customExams.minutes, description: customExams.description, questionsJson: customExams.questionsJson }).from(customExams)
    .where(and(eq(customExams.id, row.examId), eq(customExams.learnerId, row.learnerId))).limit(1);
  if (!current) return unchanged;
  const currentQuestions = parse(current.questionsJson, []);
  const repaired = pretest && current.minutes === 0
    ? reconcileUncertaintyChoices(exam, currentQuestions, current.description)
    : unchanged;
  const withAudio = addMatchingAudio(repaired.exam, currentQuestions);
  return { ...repaired, exam: current.minutes === 0 ? { ...withAudio, minutes: 0, enforceQuestionTime: false } : withAudio };
}

async function attemptPayload(row: AttemptRow, resumed: { exam: CustomExam; removedIndices: Record<string, number> }) {
  const { exam, removedIndices } = resumed;
  const access = await examAccess(row.examId, row.learnerId);
  return { id: row.id, examId: row.examId, learnerId: row.learnerId, pretest: access.pretest, revision: row.revision, exam: row.status === "completed" ? exam : publicExam(exam), answers: row.status === "completed" ? null : remapUncertaintyAnswers(parse(row.answersJson, {}), removedIndices), elapsedSeconds: exam.minutes > 0 ? row.elapsedSeconds : 0, questionIndex: row.questionIndex, status: row.status, result: row.status === "completed" ? parse(row.resultJson, null) : null, createdAt: row.createdAt, completedAt: row.completedAt, serverNow: Date.now() };
}

export async function GET(request: Request) {
  if (!(await isAuthorized(request))) return NextResponse.json({ error: "ต้องกรอกรหัสก่อน" }, { status: 401 });
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (id) {
    const [row] = await getDb().select().from(customExamAttempts).where(eq(customExamAttempts.id, id)).limit(1);
    if (!row || row.learnerId !== await siteLearnerId(request)) return NextResponse.json({ error: "ไม่พบผลสอบ" }, { status: 404 });
    const access = await examAccess(row.examId, row.learnerId);
    if (!access.allowed) return NextResponse.json({ error: "เรียนวันก่อนหน้าให้เสร็จก่อน" }, { status: 403 });
    const snapshot = parse<CustomExam | null>(row.examJson, null);
    if (!snapshot) return NextResponse.json({ error: "ข้อมูลรอบสอบไม่ครบ" }, { status: 500 });
    return NextResponse.json({ attempt: await attemptPayload(row, await resumeExam(row, snapshot, access.pretest)) }, { headers: noStore });
  }
  const examId = url.searchParams.get("exam") ?? "";
  const [exam] = await getDb().select({ id: customExams.id, learnerId: customExams.learnerId }).from(customExams).where(eq(customExams.id, examId)).limit(1);
  if (!exam || exam.learnerId !== await siteLearnerId(request)) return NextResponse.json({ error: "ไม่พบแบบทดสอบ" }, { status: 404 });
  if (!(await examAccess(examId, exam.learnerId)).allowed) return NextResponse.json({ error: "เรียนวันก่อนหน้าให้เสร็จก่อน" }, { status: 403 });
  const requestedOffset = Number(url.searchParams.get("offset")) || 0;
  const offset = Number.isSafeInteger(requestedOffset) ? Math.max(0, requestedOffset) : 0;
  const rows = await getDb().select().from(customExamAttempts).where(eq(customExamAttempts.examId, examId)).orderBy(desc(customExamAttempts.createdAt), desc(customExamAttempts.id)).limit(31).offset(offset);
  return NextResponse.json({ attempts: rows.slice(0, 30).map((row) => { const result = row.status === "completed" ? parse<{ correct: number; autoTotal: number; total: number; pendingReview: number } | null>(row.resultJson, null) : null; return { id: row.id, status: row.status, elapsedSeconds: row.elapsedSeconds, createdAt: row.createdAt, completedAt: row.completedAt, result: result ? { correct: result.correct, autoTotal: result.autoTotal, total: result.total, pendingReview: result.pendingReview } : null }; }), nextOffset: rows.length > 30 ? offset + 30 : null }, { headers: noStore });
}

export async function POST(request: Request) {
  const receivedAt = Date.now();
  if (!(await isAuthorized(request))) return NextResponse.json({ error: "ต้องกรอกรหัสก่อน" }, { status: 401 });
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const action = typeof body?.action === "string" ? body.action : "";
  const db = getDb();
  if (action === "start") {
    const examId = typeof body?.examId === "string" ? body.examId : "";
    const [row] = await db.select().from(customExams).where(and(eq(customExams.id, examId), eq(customExams.status, "published"))).limit(1);
    if (!row || row.learnerId !== await siteLearnerId(request)) return NextResponse.json({ error: "แบบทดสอบยังไม่พร้อม" }, { status: 404 });
    const access = await examAccess(examId, row.learnerId);
    if (!access.allowed) return NextResponse.json({ error: "เรียนวันก่อนหน้าให้เสร็จก่อน" }, { status: 403 });
    const exam: CustomExam = { id: row.id, learnerId: row.learnerId, courseId: row.courseId, title: row.title, description: row.description, minutes: row.minutes, enforceQuestionTime: row.enforceQuestionTime, questions: parse(row.questionsJson, []), status: "published" };
    if (!exam.questions.length) return NextResponse.json({ error: "ยังไม่มีข้อสอบ" }, { status: 400 });
    const [ongoing] = await db.select().from(customExamAttempts).where(and(eq(customExamAttempts.examId, examId), eq(customExamAttempts.learnerId, row.learnerId), eq(customExamAttempts.status, "in_progress"))).orderBy(desc(customExamAttempts.updatedAt)).limit(1);
    if (ongoing) {
      const snapshot = parse<CustomExam>(ongoing.examJson, exam);
      return NextResponse.json({ attempt: await attemptPayload(ongoing, await resumeExam(ongoing, snapshot, access.pretest)) }, { headers: noStore });
    }
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const [started] = await db.insert(customExamAttempts).values({ id, examId, learnerId: exam.learnerId, examJson: JSON.stringify(exam), answersJson: "{}", elapsedSeconds: 0, questionIndex: 0, status: "in_progress", createdAt: now, updatedAt: now }).returning();
    return NextResponse.json({ attempt: await attemptPayload(started, { exam, removedIndices: {} }) }, { headers: noStore });
  }
  const id = typeof body?.id === "string" ? body.id : "";
  const [row] = await db.select().from(customExamAttempts).where(eq(customExamAttempts.id, id)).limit(1);
  if (!row || row.learnerId !== await siteLearnerId(request)) return NextResponse.json({ error: "ไม่พบรอบสอบ" }, { status: 404 });
  const access = await examAccess(row.examId, row.learnerId);
  if (!access.allowed) return NextResponse.json({ error: "เรียนวันก่อนหน้าให้เสร็จก่อน" }, { status: 403 });
  const snapshot = parse<CustomExam | null>(row.examJson, null);
  if (!snapshot) return NextResponse.json({ error: "ข้อมูลรอบสอบไม่ครบ" }, { status: 500 });
  if (action === "save" || action === "complete") {
    if (row.status === "completed") return NextResponse.json({ error: "รอบนี้ส่งแล้ว กรุณาโหลดข้อมูลล่าสุด", code: "stale" }, { status: 409 });
    if (!Number.isInteger(body?.revision) || body?.revision !== row.revision) return NextResponse.json({ error: "มีการทำต่อจากอีกหน้าหรืออุปกรณ์ กรุณาโหลดข้อมูลล่าสุด", code: "stale" }, { status: 409 });
    const { exam, removedIndices } = await resumeExam(row, snapshot, access.pretest);
    if (action === "complete" && exam.minutes === 0 && body?.untimed !== true) {
      return NextResponse.json({ error: "ชุดนี้เปลี่ยนเป็นไม่จับเวลาแล้ว รีเฟรชหน้าเพื่อทำต่อ" }, { status: 409 });
    }
    let timing: ReturnType<typeof examTiming>;
    try { timing = examTiming(exam.minutes, row.createdAt, receivedAt); }
    catch { return NextResponse.json({ error: "ข้อมูลเวลาเริ่มสอบไม่ถูกต้อง" }, { status: 500 }); }
    if (action === "save" && timing.expired) return NextResponse.json({ error: "หมดเวลาสอบแล้ว กดส่งคำตอบที่บันทึกไว้ล่าสุด", code: "expired" }, { status: 409 });
    const incoming = body?.answers && typeof body.answers === "object" && !Array.isArray(body.answers) ? body.answers as Record<string, unknown> : {};
    const lastSaved = parse<Record<string, unknown>>(row.answersJson, {});
    const raw = remapUncertaintyAnswers(answersAtDeadline(timing.expired, incoming, lastSaved), removedIndices);
    const answers = Object.fromEntries(exam.questions.map((question) => {
      const answer = normalizeAnswer(question, raw[question.id]);
      if (exam.minutes === 0) answer.timeSeconds = 0;
      return [question.id, answer];
    })) as Record<string, Answer>;
    const elapsedSeconds = timing.elapsedSeconds;
    const questionIndex = timing.expired ? row.questionIndex : Math.max(0, Math.min(exam.questions.length - 1, Math.floor(Number(body?.questionIndex) || 0)));
    const now = new Date().toISOString();
    const inProgress = and(eq(customExamAttempts.id, id), eq(customExamAttempts.status, "in_progress"), eq(customExamAttempts.revision, row.revision));
    if (action === "save") {
      const [saved] = await db.update(customExamAttempts).set({ answersJson: JSON.stringify(answers), elapsedSeconds, questionIndex, revision: row.revision + 1, updatedAt: now }).where(inProgress).returning({ revision: customExamAttempts.revision });
      if (!saved) return NextResponse.json({ error: "มีการทำต่อจากอีกหน้าหรืออุปกรณ์ กรุณาโหลดข้อมูลล่าสุด", code: "stale" }, { status: 409 });
      return NextResponse.json({ saved: true, revision: saved.revision }, { headers: noStore });
    }
    if (access.pretest && !pretestComplete(exam.questions, answers)) {
      return NextResponse.json({ error: "ตอบหรือเลือกไม่มั่นใจ / ไม่รู้ให้ครบทุกข้อ" }, { status: 400 });
    }
    const { result } = summarizeExam(exam, answers, elapsedSeconds);
    const [completed] = await db.update(customExamAttempts).set({ examJson: JSON.stringify(exam), answersJson: JSON.stringify(answers), elapsedSeconds, questionIndex, resultJson: JSON.stringify(result), status: "completed", revision: row.revision + 1, completedAt: now, updatedAt: now }).where(inProgress).returning({ id: customExamAttempts.id, revision: customExamAttempts.revision });
    if (!completed) return NextResponse.json({ error: "มีการทำต่อจากอีกหน้าหรืออุปกรณ์ กรุณาโหลดข้อมูลล่าสุด", code: "stale" }, { status: 409 });
    await saveExamPass(row.examId, row.learnerId, row.id, result);
    return NextResponse.json({ saved: true, result, revision: completed.revision }, { headers: noStore });
  }
  if (row.status !== "completed") return NextResponse.json({ error: "ส่งข้อสอบก่อน" }, { status: 409 });
  const result = parse<ReturnType<typeof summarizeExam>["result"] | null>(row.resultJson, null);
  if (!result) return NextResponse.json({ error: "ไม่พบผลสอบ" }, { status: 500 });
  if (action === "reflect") {
    const notes = body?.notes && typeof body.notes === "object" && !Array.isArray(body.notes) ? body.notes as Record<string, unknown> : {};
    for (const detail of result.details) if (detail.guessed && typeof notes[detail.id] === "string") detail.note = String(notes[detail.id]).trim().slice(0, 1500);
  } else if (action === "review") {
    const questionId = typeof body?.questionId === "string" ? body.questionId : "";
    const detail = result.details.find((item) => item.id === questionId);
    if (!detail || detail.skipped || !["written", "paper", "checklist"].includes(detail.kind ?? "") || !["met", "needs_practice"].includes(String(body?.verdict))) return NextResponse.json({ error: "ตรวจข้อนี้ไม่ได้" }, { status: 400 });
    detail.correct = body?.verdict === "met";
    detail.manualFeedback = typeof body?.feedback === "string" ? body.feedback.trim().slice(0, 1500) : "";
    detail.reviewedAt = new Date().toISOString();
    result.pendingReview = result.details.filter((item) => item.correct === null && !item.skipped).length;
  } else return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  result.weakTopics = [...new Set(result.details.filter((item) => item.skipped || item.guessed || item.correct !== true).map((item) => item.topic))];
  const [updated] = await db.update(customExamAttempts).set({ resultJson: JSON.stringify(result), revision: row.revision + 1, updatedAt: new Date().toISOString() }).where(and(eq(customExamAttempts.id, id), eq(customExamAttempts.revision, row.revision))).returning({ id: customExamAttempts.id });
  if (!updated) return NextResponse.json({ error: "ผลสอบมีการเปลี่ยนแปลง กรุณาโหลดข้อมูลล่าสุด", code: "stale" }, { status: 409 });
  await saveExamPass(row.examId, row.learnerId, row.id, result);
  return NextResponse.json({ saved: true, result }, { headers: noStore });
}
