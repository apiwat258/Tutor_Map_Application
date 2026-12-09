import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { learningLessonProgress, studyDayReadings, studyModules } from "@/db/schema";
import { siteLearnerId } from "@/lib/auth";
import { getStudyModule, listStudyModules } from "@/lib/study";
import { optionalStudyDate } from "@/lib/study-validation";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const createSchema = z.object({
  action: z.literal("create"),
  title: z.string().trim().min(1).max(120),
  goal: z.string().trim().max(500).default(""),
  targetDate: optionalStudyDate,
});

export async function GET(request: Request) {
  const learnerId = await siteLearnerId(request);
  if (!learnerId) return NextResponse.json({ error: "เข้าสู่ระบบก่อน" }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (id) {
    const module = await getStudyModule(id, learnerId);
    if (!module) return NextResponse.json({ error: "ไม่พบโมดูล" }, { status: 404 });
    const days = module.pretest && !module.pretest.passed
      ? []
      : module.days.map((day) => day.unlocked ? day : { ...day, resources: [], exams: [] });
    const chapters = module.pretest && !module.pretest.passed ? [] : module.chapters.map((chapter) => ({
      ...chapter,
      lessons: chapter.lessons.map((lesson) => lesson.unlocked ? lesson : { ...lesson, resources: [], practice: "", quiz: null }),
      finalExam: chapter.finalUnlocked || chapter.complete ? chapter.finalExam : null,
    }));
    return NextResponse.json({ module: { ...module, days, chapters } }, { headers: noStore });
  }
  const modules = await listStudyModules(learnerId);
  const summaries = await Promise.all(modules.map(async (item) => {
    const detail = await getStudyModule(item.id, learnerId);
    const chapters = detail?.chapters ?? [];
    const roadmap = item.planType === "structured" ? chapters : [...(detail?.days ?? []), ...chapters];
    const unitLabel = item.planType === "structured" ? "บท" : chapters.length ? "ขั้น" : "วัน";
    return { ...item, totalDays: roadmap.length, completedDays: roadmap.filter((part) => part.complete).length, unitLabel, pretestPending: Boolean(detail?.pretest && !detail.pretest.passed), nextDay: roadmap.find((part) => part.unlocked && !part.complete)?.title ?? null };
  }));
  return NextResponse.json({ modules: summaries }, { headers: noStore });
}

export async function POST(request: Request) {
  const learnerId = await siteLearnerId(request);
  if (!learnerId) return NextResponse.json({ error: "เข้าสู่ระบบก่อน" }, { status: 401 });
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (body?.action === "create") {
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "ตรวจสอบชื่อและวันที่อีกครั้ง" }, { status: 400 });
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    await getDb().insert(studyModules).values({ id, learnerId, title: parsed.data.title, goal: parsed.data.goal, targetDate: parsed.data.targetDate || null, planType: "structured", createdAt: now, updatedAt: now });
    return NextResponse.json({ id }, { headers: noStore });
  }
  if (body?.action === "finishReading" && typeof body.moduleId === "string" && typeof body.dayId === "string") {
    const module = await getStudyModule(body.moduleId, learnerId);
    const day = module?.days.find((item) => item.id === body.dayId);
    if (!day || !day.unlocked || !day.resources.length) return NextResponse.json({ error: "ยังเปิดวันเรียนนี้ไม่ได้" }, { status: 403 });
    await getDb().insert(studyDayReadings).values({ dayId: day.id, learnerId, completedAt: new Date().toISOString() }).onConflictDoNothing();
    return NextResponse.json({ saved: true }, { headers: noStore });
  }
  if ((body?.action === "finishContent" || body?.action === "finishPractice") && typeof body.moduleId === "string" && typeof body.lessonId === "string") {
    const module = await getStudyModule(body.moduleId, learnerId);
    if (!module) return NextResponse.json({ error: "ไม่พบโมดูล" }, { status: 404 });
    const lesson = module.chapters.flatMap((chapter) => chapter.lessons).find((item) => item.id === body.lessonId);
    if (!lesson?.unlocked) return NextResponse.json({ error: "ทำบทก่อนหน้าให้เสร็จก่อน" }, { status: 403 });
    const content = body.action === "finishContent";
    if (content && !lesson.resources.length) return NextResponse.json({ error: "เนื้อหายังไม่พร้อม" }, { status: 400 });
    if (!content && (!lesson.contentDone || !lesson.practice.trim())) return NextResponse.json({ error: "อ่านเนื้อหาให้เสร็จก่อน" }, { status: 400 });
    const now = new Date().toISOString();
    const values = { lessonId: lesson.id, learnerId, contentDone: content || lesson.contentDone, practiceDone: !content || lesson.practiceDone, updatedAt: now };
    await getDb().insert(learningLessonProgress).values(values).onConflictDoUpdate({ target: learningLessonProgress.lessonId, set: content ? { contentDone: true, updatedAt: now } : { practiceDone: true, updatedAt: now }, setWhere: eq(learningLessonProgress.learnerId, learnerId) });
    return NextResponse.json({ saved: true }, { headers: noStore });
  }
  return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
}
