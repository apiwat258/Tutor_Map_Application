import { NextResponse } from "next/server";
import { and, desc, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { customExams } from "@/db/schema";
import { isAuthorized, siteLearnerId } from "@/lib/auth";
import { courses, learners } from "@/lib/catalog";
import { publishErrors, sanitizeExam, type CustomExam } from "@/lib/custom-exams";
import { isHsk4Pretest } from "@/lib/hsk4-pretest";

export const dynamic = "force-dynamic";

function validPair(learnerId: string, courseId: string) {
  return courses.some((course) => course.id === courseId && course.learnerId === learnerId && !("sample" in course && course.sample));
}

function toExam(row: typeof customExams.$inferSelect): CustomExam {
  return { id: row.id, learnerId: row.learnerId, courseId: row.courseId, title: row.title, description: row.description, minutes: row.minutes, enforceQuestionTime: row.enforceQuestionTime, questions: JSON.parse(row.questionsJson), status: row.status === "published" ? "published" : "draft" };
}

export async function GET(request: Request) {
  if (!(await isAuthorized(request))) return NextResponse.json({ error: "ต้องกรอกรหัสก่อน" }, { status: 401 });
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (id) {
    if (isHsk4Pretest(id)) return NextResponse.json({ error: "เปิดแบบประเมินนี้จากโมดูล HSK 4" }, { status: 403 });
    const [row] = await getDb().select().from(customExams).where(eq(customExams.id, id)).limit(1);
    if (!row || row.learnerId !== siteLearnerId() || row.status === "archived") return NextResponse.json({ error: "ไม่พบแบบทดสอบ" }, { status: 404 });
    return NextResponse.json({ exam: toExam(row) }, { headers: { "Cache-Control": "no-store" } });
  }
  const learnerId = url.searchParams.get("learner") ?? "";
  if (learnerId !== siteLearnerId()) return NextResponse.json({ error: "ไม่พบผู้เรียน" }, { status: 404 });
  if (!learners.some((learner) => learner.id === learnerId)) return NextResponse.json({ error: "ไม่พบผู้เรียน" }, { status: 400 });
  const rows = await getDb().select().from(customExams).where(and(eq(customExams.learnerId, learnerId), ne(customExams.status, "archived"))).orderBy(desc(customExams.updatedAt));
  return NextResponse.json({ exams: rows.map((row) => ({ id: row.id, learnerId: row.learnerId, courseId: row.courseId, title: row.title, description: row.description, minutes: row.minutes, enforceQuestionTime: row.enforceQuestionTime, questionCount: (JSON.parse(row.questionsJson) as unknown[]).length, status: row.status, updatedAt: row.updatedAt, pretest: isHsk4Pretest(row.id) })) }, { headers: { "Cache-Control": "no-store" } });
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
    if (learnerId !== siteLearnerId()) return NextResponse.json({ error: "ไม่พบผู้เรียน" }, { status: 404 });
    if (!validPair(learnerId, courseId)) return NextResponse.json({ error: "เลือกวิชาให้ถูกต้อง" }, { status: 400 });
    const now = new Date().toISOString();
    const exam = sanitizeExam({ title: "แบบทดสอบใหม่", description: "", minutes: 15, questions: [] }, crypto.randomUUID(), learnerId, courseId);
    await db.insert(customExams).values({ id: exam.id, learnerId, courseId, title: exam.title, description: exam.description, minutes: exam.minutes, enforceQuestionTime: exam.enforceQuestionTime, questionsJson: "[]", status: "draft", createdAt: now, updatedAt: now });
    return NextResponse.json({ exam });
  }
  const id = typeof body?.id === "string" ? body.id : "";
  if (isHsk4Pretest(id)) return NextResponse.json({ error: "ชุดนี้ใช้เปิดบทเรียน HSK 4 จึงแก้ไขหรือซ่อนจากคลังข้อสอบไม่ได้" }, { status: 403 });
  const [row] = await db.select().from(customExams).where(eq(customExams.id, id)).limit(1);
  if (!row || row.learnerId !== siteLearnerId() || row.status === "archived") return NextResponse.json({ error: "ไม่พบแบบทดสอบ" }, { status: 404 });
  if (action === "archive") {
    await db.update(customExams).set({ status: "archived", updatedAt: new Date().toISOString() }).where(eq(customExams.id, id));
    return NextResponse.json({ saved: true });
  }
  if (!validPair(row.learnerId, row.courseId) || !["save", "publish"].includes(action)) return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  let exam: CustomExam;
  try { exam = sanitizeExam(body?.exam, row.id, row.learnerId, row.courseId); }
  catch (reason) { return NextResponse.json({ error: reason instanceof Error ? reason.message : "ข้อมูลแบบทดสอบไม่ถูกต้อง" }, { status: 400 }); }
  if (action === "publish" || row.status === "published") {
    const errors = publishErrors(exam);
    if (errors.length) return NextResponse.json({ error: errors.slice(0, 5).join(" · "), errors }, { status: 400 });
  }
  exam.status = action === "publish" || row.status === "published" ? "published" : "draft";
  await db.update(customExams).set({ title: exam.title, description: exam.description, minutes: exam.minutes, enforceQuestionTime: exam.enforceQuestionTime, questionsJson: JSON.stringify(exam.questions), status: exam.status, updatedAt: new Date().toISOString() }).where(eq(customExams.id, id));
  return NextResponse.json({ saved: true, exam });
}
