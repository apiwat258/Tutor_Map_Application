import { NextResponse } from "next/server";
import { and, desc, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { customExams, learningExamLinks, studyExamLinks, studyModules } from "@/db/schema";
import { isAuthorized, siteLearnerId } from "@/lib/auth";
import { courses, learners } from "@/lib/catalog";
import { publishErrors, sanitizeExam, type CustomExam } from "@/lib/custom-exams";
import { examAccess } from "@/lib/study";

export const dynamic = "force-dynamic";

async function validPair(learnerId: string, courseId: string) {
  if (courses.some((course) => course.id === courseId && course.learnerId === learnerId && !("sample" in course && course.sample))) return true;
  const [module] = await getDb().select({ id: studyModules.id }).from(studyModules).where(and(eq(studyModules.id, courseId), eq(studyModules.learnerId, learnerId))).limit(1);
  return Boolean(module);
}

function toExam(row: typeof customExams.$inferSelect): CustomExam {
  return { id: row.id, learnerId: row.learnerId, courseId: row.courseId, title: row.title, description: row.description, minutes: row.minutes, enforceQuestionTime: row.enforceQuestionTime, questions: JSON.parse(row.questionsJson), status: row.status === "published" ? "published" : "draft" };
}

export async function GET(request: Request) {
  if (!(await isAuthorized(request))) return NextResponse.json({ error: "ต้องกรอกรหัสก่อน" }, { status: 401 });
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (id) {
    const [row] = await getDb().select().from(customExams).where(eq(customExams.id, id)).limit(1);
    if (!row || row.learnerId !== await siteLearnerId(request) || row.status === "archived") return NextResponse.json({ error: "ไม่พบแบบทดสอบ" }, { status: 404 });
    const [assignment] = await getDb().select().from(studyExamLinks).where(eq(studyExamLinks.examId, id)).limit(1);
    const [structuredAssignment] = assignment ? [] : await getDb().select().from(learningExamLinks).where(eq(learningExamLinks.examId, id)).limit(1);
    if (assignment || structuredAssignment) return NextResponse.json({ error: "ชุดนี้อยู่ในแผนเรียน" }, { status: 403 });
    return NextResponse.json({ exam: toExam(row) }, { headers: { "Cache-Control": "no-store" } });
  }
  const learnerId = url.searchParams.get("learner") ?? "";
  if (learnerId !== await siteLearnerId(request)) return NextResponse.json({ error: "ไม่พบผู้เรียน" }, { status: 404 });
  if (!learners.some((learner) => learner.id === learnerId)) return NextResponse.json({ error: "ไม่พบผู้เรียน" }, { status: 400 });
  const rows = await getDb().select().from(customExams).where(and(eq(customExams.learnerId, learnerId), ne(customExams.status, "archived"))).orderBy(desc(customExams.updatedAt));
  const links = await getDb().select().from(studyExamLinks);
  const structuredLinks = await getDb().select().from(learningExamLinks);
  const visible = await Promise.all(rows.map(async (row) => {
    const assigned = links.some((link) => link.examId === row.id) || structuredLinks.some((link) => link.examId === row.id);
    const access = assigned ? await examAccess(row.id, learnerId) : { allowed: true };
    if (!access.allowed) return null;
    return { id: row.id, learnerId: row.learnerId, courseId: row.courseId, title: row.title, description: row.description, minutes: row.minutes, enforceQuestionTime: row.enforceQuestionTime, questionCount: (JSON.parse(row.questionsJson) as unknown[]).length, status: row.status, updatedAt: row.updatedAt, assigned };
  }));
  return NextResponse.json({ exams: visible.filter(Boolean) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!(await isAuthorized(request))) return NextResponse.json({ error: "ต้องกรอกรหัสก่อน" }, { status: 401 });
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const action = typeof body?.action === "string" ? body.action : "";
  const db = getDb();
  if (action === "create") {
    const learnerId = typeof body?.learnerId === "string" ? body.learnerId : "";
    const courseId = typeof body?.courseId === "string" ? body.courseId : "";
    if (learnerId !== await siteLearnerId(request)) return NextResponse.json({ error: "ไม่พบผู้เรียน" }, { status: 404 });
    if (!(await validPair(learnerId, courseId))) return NextResponse.json({ error: "เลือกวิชาให้ถูกต้อง" }, { status: 400 });
    const now = new Date().toISOString();
    const exam = sanitizeExam({ title: "แบบทดสอบใหม่", description: "", minutes: 15, questions: [] }, crypto.randomUUID(), learnerId, courseId);
    await db.insert(customExams).values({ id: exam.id, learnerId, courseId, title: exam.title, description: exam.description, minutes: exam.minutes, enforceQuestionTime: exam.enforceQuestionTime, questionsJson: "[]", status: "draft", createdAt: now, updatedAt: now });
    return NextResponse.json({ exam });
  }
  const id = typeof body?.id === "string" ? body.id : "";
  const [row] = await db.select().from(customExams).where(eq(customExams.id, id)).limit(1);
  if (!row || row.learnerId !== await siteLearnerId(request) || row.status === "archived") return NextResponse.json({ error: "ไม่พบแบบทดสอบ" }, { status: 404 });
  const [assignment] = await db.select().from(studyExamLinks).where(eq(studyExamLinks.examId, id)).limit(1);
  const [structuredAssignment] = assignment ? [] : await db.select().from(learningExamLinks).where(eq(learningExamLinks.examId, id)).limit(1);
  if (assignment || structuredAssignment) return NextResponse.json({ error: "ชุดนี้อยู่ในแผนเรียน กรุณาขอให้ผู้จัดแผนแก้ไข" }, { status: 409 });
  if (action === "archive") {
    await db.update(customExams).set({ status: "archived", updatedAt: new Date().toISOString() }).where(eq(customExams.id, id));
    return NextResponse.json({ saved: true });
  }
  if (!(await validPair(row.learnerId, row.courseId)) || !["save", "publish"].includes(action)) return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  let exam: CustomExam;
  try { exam = sanitizeExam(body?.exam, row.id, row.learnerId, row.courseId); }
  catch (reason) { return NextResponse.json({ error: reason instanceof Error ? reason.message : "ข้อมูลแบบทดสอบไม่ถูกต้อง" }, { status: 400 }); }
  if (action === "publish" || row.status === "published") {
    const errors = publishErrors(exam);
    if (errors.length) return NextResponse.json({ error: errors.slice(0, 5).join(" · "), errors }, { status: 400 });
  }
  exam.status = action === "publish" || row.status === "published" ? "published" : "draft";
  const updated = await db.update(customExams).set({ title: exam.title, description: exam.description, minutes: exam.minutes, enforceQuestionTime: exam.enforceQuestionTime, questionsJson: JSON.stringify(exam.questions), status: exam.status, updatedAt: new Date().toISOString() }).where(and(eq(customExams.id, id), eq(customExams.status, row.status))).returning({ id: customExams.id });
  if (!updated.length) return NextResponse.json({ error: "สถานะชุดข้อสอบเปลี่ยนแล้ว กรุณาเปิดอีกครั้ง" }, { status: 409 });
  return NextResponse.json({ saved: true, exam });
}
