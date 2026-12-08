import { NextResponse } from "next/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { customExamAttempts, customExams } from "@/db/schema";
import { isAuthorized, siteLearnerId } from "@/lib/auth";
import { normalizeAnswer, type Answer } from "@/lib/assessment";
import { publicExam, summarizeExam, type CustomExam } from "@/lib/custom-exams";
import { isHsk4Pretest } from "@/lib/hsk4-pretest";
import { hsk4PretestSize } from "@/lib/hsk4-study";

export const dynamic = "force-dynamic";

const parse = <T,>(value: string | null, fallback: T): T => { try { return value ? JSON.parse(value) as T : fallback; } catch { return fallback; } };
const noStore = { "Cache-Control": "no-store" };

type AttemptRow = typeof customExamAttempts.$inferSelect;

async function resumeExam(row: AttemptRow, exam: CustomExam) {
  if (row.status === "completed" || exam.minutes === 0) return exam;
  const [current] = await getDb().select({ minutes: customExams.minutes }).from(customExams)
    .where(and(eq(customExams.id, row.examId), eq(customExams.learnerId, row.learnerId))).limit(1);
  return current?.minutes === 0 ? { ...exam, minutes: 0, enforceQuestionTime: false } : exam;
}

function attemptPayload(row: AttemptRow, exam: CustomExam) {
  return { id: row.id, examId: row.examId, learnerId: row.learnerId, pretest: isHsk4Pretest(row.examId), exam: row.status === "completed" ? exam : publicExam(exam), answers: row.status === "completed" ? null : parse(row.answersJson, {}), elapsedSeconds: exam.minutes > 0 ? row.elapsedSeconds : 0, questionIndex: row.questionIndex, status: row.status, result: row.status === "completed" ? parse(row.resultJson, null) : null, createdAt: row.createdAt, completedAt: row.completedAt };
}

export async function GET(request: Request) {
  if (!(await isAuthorized(request))) return NextResponse.json({ error: "ต้องกรอกรหัสก่อน" }, { status: 401 });
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (id) {
    const [row] = await getDb().select().from(customExamAttempts).where(eq(customExamAttempts.id, id)).limit(1);
    if (!row || row.learnerId !== siteLearnerId()) return NextResponse.json({ error: "ไม่พบผลสอบ" }, { status: 404 });
    const snapshot = parse<CustomExam | null>(row.examJson, null);
    if (!snapshot) return NextResponse.json({ error: "ข้อมูลรอบสอบไม่ครบ" }, { status: 500 });
    return NextResponse.json({ attempt: attemptPayload(row, await resumeExam(row, snapshot)) }, { headers: noStore });
  }
  const examId = url.searchParams.get("exam") ?? "";
  const [exam] = await getDb().select({ id: customExams.id, learnerId: customExams.learnerId }).from(customExams).where(eq(customExams.id, examId)).limit(1);
  if (!exam || exam.learnerId !== siteLearnerId()) return NextResponse.json({ error: "ไม่พบแบบทดสอบ" }, { status: 404 });
  const rows = await getDb().select().from(customExamAttempts).where(eq(customExamAttempts.examId, examId)).orderBy(desc(customExamAttempts.createdAt)).limit(30);
  return NextResponse.json({ attempts: rows.map((row) => { const result = row.status === "completed" ? parse<{ correct: number; autoTotal: number; total: number; pendingReview: number } | null>(row.resultJson, null) : null; return { id: row.id, status: row.status, elapsedSeconds: row.elapsedSeconds, createdAt: row.createdAt, completedAt: row.completedAt, result: result ? { correct: result.correct, autoTotal: result.autoTotal, total: result.total, pendingReview: result.pendingReview } : null }; }) }, { headers: noStore });
}

export async function POST(request: Request) {
  if (!(await isAuthorized(request))) return NextResponse.json({ error: "ต้องกรอกรหัสก่อน" }, { status: 401 });
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const action = typeof body?.action === "string" ? body.action : "";
  const db = getDb();
  if (action === "start") {
    const examId = typeof body?.examId === "string" ? body.examId : "";
    const [row] = await db.select().from(customExams).where(and(eq(customExams.id, examId), eq(customExams.status, "published"))).limit(1);
    if (!row || row.learnerId !== siteLearnerId()) return NextResponse.json({ error: "แบบทดสอบยังไม่พร้อม" }, { status: 404 });
    const exam: CustomExam = { id: row.id, learnerId: row.learnerId, courseId: row.courseId, title: row.title, description: row.description, minutes: row.minutes, enforceQuestionTime: row.enforceQuestionTime, questions: parse(row.questionsJson, []), status: "published" };
    const pretest = isHsk4Pretest(examId);
    if (!exam.questions.length) return NextResponse.json({ error: "ยังไม่มีข้อสอบ" }, { status: 400 });
    if (pretest) {
      if (exam.learnerId !== "sister" || exam.courseId !== "hsk4" || exam.questions.length !== hsk4PretestSize || exam.minutes !== 0) {
        return NextResponse.json({ error: "แบบประเมินก่อนเรียนยังไม่พร้อม" }, { status: 409 });
      }
      const [existing] = await db.select().from(customExamAttempts).where(and(
        eq(customExamAttempts.examId, examId),
        eq(customExamAttempts.learnerId, exam.learnerId),
        eq(customExamAttempts.status, "in_progress"),
        sql`json_array_length(${customExamAttempts.examJson}, '$.questions') = ${hsk4PretestSize}`,
      )).orderBy(desc(customExamAttempts.updatedAt)).limit(1);
      if (existing) {
        const snapshot = parse<CustomExam>(existing.examJson, exam);
        return NextResponse.json({ attempt: attemptPayload(existing, await resumeExam(existing, snapshot)) }, { headers: noStore });
      }
    }
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const [started] = await db.insert(customExamAttempts).values({ id, examId, learnerId: exam.learnerId, examJson: JSON.stringify(exam), answersJson: "{}", elapsedSeconds: 0, questionIndex: 0, status: "in_progress", createdAt: now, updatedAt: now }).returning();
    return NextResponse.json({ attempt: attemptPayload(started, exam) }, { headers: noStore });
  }
  const id = typeof body?.id === "string" ? body.id : "";
  const [row] = await db.select().from(customExamAttempts).where(eq(customExamAttempts.id, id)).limit(1);
  if (!row || row.learnerId !== siteLearnerId()) return NextResponse.json({ error: "ไม่พบรอบสอบ" }, { status: 404 });
  const snapshot = parse<CustomExam | null>(row.examJson, null);
  if (!snapshot) return NextResponse.json({ error: "ข้อมูลรอบสอบไม่ครบ" }, { status: 500 });
  if (action === "save" || action === "complete") {
    if (row.status === "completed") return NextResponse.json({ error: "รอบนี้ส่งแล้ว" }, { status: 409 });
    const exam = await resumeExam(row, snapshot);
    if (action === "complete" && exam.minutes === 0 && body?.untimed !== true) {
      return NextResponse.json({ error: "ชุดนี้เปลี่ยนเป็นไม่จับเวลาแล้ว รีเฟรชหน้าเพื่อทำต่อ" }, { status: 409 });
    }
    const raw = body?.answers && typeof body.answers === "object" && !Array.isArray(body.answers) ? body.answers as Record<string, unknown> : {};
    const answers = Object.fromEntries(exam.questions.map((question) => {
      const answer = normalizeAnswer(question, raw[question.id]);
      if (exam.minutes === 0) answer.timeSeconds = 0;
      return [question.id, answer];
    })) as Record<string, Answer>;
    const elapsedSeconds = Math.max(0, Math.min(exam.minutes * 60, Math.floor(Number(body?.elapsedSeconds) || 0)));
    const questionIndex = Math.max(0, Math.min(exam.questions.length - 1, Math.floor(Number(body?.questionIndex) || 0)));
    const now = new Date().toISOString();
    const inProgress = and(eq(customExamAttempts.id, id), eq(customExamAttempts.status, "in_progress"));
    if (action === "save") {
      await db.update(customExamAttempts).set({ answersJson: JSON.stringify(answers), elapsedSeconds, questionIndex, updatedAt: now }).where(inProgress);
      return NextResponse.json({ saved: true }, { headers: noStore });
    }
    const { result } = summarizeExam(exam, answers, elapsedSeconds);
    if (isHsk4Pretest(row.examId) && (result.total !== hsk4PretestSize || result.answered !== hsk4PretestSize)) {
      return NextResponse.json({ error: `ตอบให้ครบ ${hsk4PretestSize} ข้อก่อนส่งแบบประเมิน` }, { status: 400 });
    }
    const [completed] = await db.update(customExamAttempts).set({ examJson: JSON.stringify(exam), answersJson: JSON.stringify(answers), elapsedSeconds, questionIndex, resultJson: JSON.stringify(result), status: "completed", completedAt: now, updatedAt: now }).where(inProgress).returning({ id: customExamAttempts.id });
    if (!completed) return NextResponse.json({ error: "รอบนี้ส่งแล้ว" }, { status: 409 });
    return NextResponse.json({ saved: true, result }, { headers: noStore });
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
  await db.update(customExamAttempts).set({ resultJson: JSON.stringify(result), updatedAt: new Date().toISOString() }).where(eq(customExamAttempts.id, id));
  return NextResponse.json({ saved: true, result }, { headers: noStore });
}
