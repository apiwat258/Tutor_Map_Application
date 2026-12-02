import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { attempts } from "@/db/schema";
import { isAuthorized } from "@/lib/auth";
import { lessonFor, lessons } from "@/lib/content";
import { courses } from "@/lib/catalog";

export const dynamic = "force-dynamic";

function validPair(learnerId: string, courseId: string) {
  return courses.some((course) => course.id === courseId && course.learnerId === learnerId);
}

function parseJson(value: string | null, fallback: unknown) {
  try { return value ? JSON.parse(value) : fallback; } catch { return fallback; }
}

function publicLesson(courseId: string, day: number) {
  const lesson = lessonFor(courseId, day);
  if (!lesson) return null;
  return { ...lesson, questions: lesson.questions.map(({ answer, explanation, ...question }) => question) };
}

function summarize(courseId: string, day: number, answers: Record<string, { selected: number | null; guessed?: boolean }>, elapsedSeconds: number) {
  const lesson = lessonFor(courseId, day)!;
  const details = lesson.questions.map((question) => {
    const submitted = answers[question.id];
    const selected = Number.isInteger(submitted?.selected) ? submitted.selected : null;
    const skipped = selected === null || selected < 0 || selected >= question.options.length;
    return { id: question.id, topic: question.topic, selected: skipped ? null : selected, answer: question.answer, correct: !skipped && selected === question.answer, skipped, guessed: Boolean(submitted?.guessed), explanation: question.explanation, options: question.options };
  });
  const answered = details.filter((item) => !item.skipped).length;
  if (answered === 0) return null;
  const correct = details.filter((item) => item.correct).length;
  const focus = [...new Set(details.filter((item) => item.skipped || !item.correct || item.guessed).map((item) => item.topic))];
  return { answered, correct, total: details.length, guessed: details.filter((item) => item.guessed).length, skipped: details.filter((item) => item.skipped).length, elapsedSeconds, focus, details };
}

function makeNextPlan(courseId: string, day: number, result: NonNullable<ReturnType<typeof summarize>>) {
  const next = lessonFor(courseId, day + 1);
  const review = result.focus.slice(0, 2);
  const topic = review.length ? review.join(" และ ") : "ทวนสั้น ๆ จากวันนี้";
  const reviewNotes = result.details.filter((item) => item.skipped || !item.correct || item.guessed).slice(0, 3).map((item) => ({ topic: item.topic, note: item.explanation }));
  const steps = [
    { title: `ทวน ${topic}`, minutes: review.length ? 15 : 5, description: review.length ? "อ่านเหตุผลของข้อที่ผิดหรือเดา แล้วลองอธิบายเองก่อนดูเฉลย" : "ตอบจากความจำก่อนเปิดเนื้อหา" },
    { title: next ? `เรียน ${next.title}` : "ทวนหัวข้อที่ยังไม่แม่น", minutes: next ? Math.max(15, Math.round(next.duration * 0.4)) : 20, description: next ? next.subtitle : "เลือกจากข้อผิดหรือข้อที่เดาในรอบล่าสุด", sourceUrl: next?.sourceUrl },
    { title: "ทำโจทย์และปิดรอบ", minutes: next ? Math.max(15, Math.round(next.duration * 0.4)) : 20, description: next ? `${next.questions.length} ข้อในเว็บ แล้วตรวจเหตุผล` : "ชุดโจทย์ใหม่สำหรับวันถัดไปยังอยู่ระหว่างเตรียม" },
  ];
  return { day: day + 1, title: next?.title ?? "ทวนและเตรียมบทถัดไป", focus: review, reviewNotes, reason: review.length ? `จาก ${result.correct}/${result.total} ข้อที่ถูก มีจุดต้องทวน: ${topic}` : `ตอบถูก ${result.correct}/${result.total} ข้อ จึงขยับไปบทถัดไป`, steps, ready: Boolean(next) };
}

export async function GET(request: Request) {
  if (!(await isAuthorized(request))) return NextResponse.json({ error: "ต้องกรอกรหัสก่อน" }, { status: 401 });
  const url = new URL(request.url);
  const learnerId = url.searchParams.get("learner") ?? "";
  const courseId = url.searchParams.get("course") ?? "";
  if (!validPair(learnerId, courseId)) return NextResponse.json({ error: "ไม่พบวิชา" }, { status: 400 });
  const rows = await getDb().select().from(attempts).where(and(eq(attempts.learnerId, learnerId), eq(attempts.courseId, courseId)));
  const sorted = rows.sort((a, b) => a.day - b.day);
  const currentDay = lessons[courseId].find((lesson) => !sorted.some((row) => row.day === lesson.day && row.status === "completed"))?.day ?? null;
  const row = sorted.find((item) => item.day === currentDay);
  const lastCompleted = [...sorted].reverse().find((item) => item.status === "completed");
  return NextResponse.json({ currentDay, lesson: currentDay ? publicLesson(courseId, currentDay) : null, progress: row ? { answers: parseJson(row.answersJson, {}), elapsedSeconds: row.elapsedSeconds, status: row.status } : null, lastResult: lastCompleted ? parseJson(lastCompleted.resultJson, null) : null, nextPlan: lastCompleted ? parseJson(lastCompleted.nextPlanJson, null) : null, completedDays: sorted.filter((item) => item.status === "completed").map((item) => item.day) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!(await isAuthorized(request))) return NextResponse.json({ error: "ต้องกรอกรหัสก่อน" }, { status: 401 });
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const learnerId = typeof body?.learnerId === "string" ? body.learnerId : "";
  const courseId = typeof body?.courseId === "string" ? body.courseId : "";
  const day = Number(body?.day);
  const action = typeof body?.action === "string" ? body.action : "";
  if (!validPair(learnerId, courseId) || !lessonFor(courseId, day) || !["save", "complete"].includes(action)) return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  const lesson = lessonFor(courseId, day)!;
  const raw = body?.answers && typeof body.answers === "object" && !Array.isArray(body.answers) ? body.answers as Record<string, { selected?: unknown; guessed?: unknown }> : {};
  const answers: Record<string, { selected: number | null; guessed: boolean }> = {};
  for (const question of lesson.questions) {
    const entry = raw[question.id];
    const selected = typeof entry?.selected === "number" ? entry.selected : null;
    answers[question.id] = { selected: selected !== null && Number.isInteger(selected) && selected >= 0 && selected < question.options.length ? selected : null, guessed: Boolean(entry?.guessed) };
  }
  const elapsedSeconds = Math.min(86400, Math.max(0, Math.floor(Number(body?.elapsedSeconds) || 0)));
  const id = `${learnerId}:${courseId}:${day}`;
  const db = getDb();
  const existing = await db.select().from(attempts).where(eq(attempts.id, id)).limit(1);
  if (existing[0]?.status === "completed") return NextResponse.json({ error: "รอบนี้ส่งแล้ว" }, { status: 409 });
  const result = action === "complete" ? summarize(courseId, day, answers, elapsedSeconds) : null;
  if (action === "complete" && !result) return NextResponse.json({ error: "ตอบอย่างน้อยหนึ่งข้อก่อนปิดรอบ" }, { status: 400 });
  const nextPlan = result ? makeNextPlan(courseId, day, result) : null;
  const values = { id, learnerId, courseId, day, answersJson: JSON.stringify(answers), elapsedSeconds, status: result ? "completed" : "in_progress", resultJson: result ? JSON.stringify(result) : null, nextPlanJson: nextPlan ? JSON.stringify(nextPlan) : null, updatedAt: new Date().toISOString() };
  await db.insert(attempts).values(values).onConflictDoUpdate({ target: attempts.id, set: values });
  return NextResponse.json({ saved: true, result, nextPlan }, { headers: { "Cache-Control": "no-store" } });
}
