import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { studyDayReadings, studyModules } from "@/db/schema";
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
    return NextResponse.json({ module: { ...module, days } }, { headers: noStore });
  }
  const modules = await listStudyModules(learnerId);
  const summaries = await Promise.all(modules.map(async (item) => {
    const detail = await getStudyModule(item.id, learnerId);
    return { ...item, totalDays: detail?.days.length ?? 0, completedDays: detail?.days.filter((day) => day.complete).length ?? 0, pretestPending: Boolean(detail?.pretest && !detail.pretest.passed), nextDay: detail?.days.find((day) => day.unlocked && !day.complete)?.title ?? null };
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
    await getDb().insert(studyModules).values({ id, learnerId, title: parsed.data.title, goal: parsed.data.goal, targetDate: parsed.data.targetDate || null, createdAt: now, updatedAt: now });
    return NextResponse.json({ id }, { headers: noStore });
  }
  if (body?.action === "finishReading" && typeof body.moduleId === "string" && typeof body.dayId === "string") {
    const module = await getStudyModule(body.moduleId, learnerId);
    const day = module?.days.find((item) => item.id === body.dayId);
    if (!day || !day.unlocked || !day.resources.length) return NextResponse.json({ error: "ยังเปิดวันเรียนนี้ไม่ได้" }, { status: 403 });
    await getDb().insert(studyDayReadings).values({ dayId: day.id, learnerId, completedAt: new Date().toISOString() }).onConflictDoNothing();
    return NextResponse.json({ saved: true }, { headers: noStore });
  }
  return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
}
