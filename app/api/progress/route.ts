import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { attempts, modulePlans } from "@/db/schema";
import { isAuthorized, siteLearnerId } from "@/lib/auth";
import { lessonFor, lessons, type Lesson } from "@/lib/content";
import { withReviewQuestions, type PriorResult } from "@/lib/adaptive";
import { courses } from "@/lib/catalog";
import { grade, isAnswered, normalizeAnswer, type Answer } from "@/lib/assessment";
import { bangkokToday, studyDate } from "@/lib/module-roadmap";
import { requiredHsk4Pretest, type Hsk4PretestGate } from "@/lib/hsk4-pretest";

export const dynamic = "force-dynamic";

function validPair(learnerId: string, courseId: string) {
  return courses.some((course) => course.id === courseId && course.learnerId === learnerId);
}

function lockedForPretest(pretest: Hsk4PretestGate) {
  return NextResponse.json({ pretest, error: "ส่งแบบประเมินก่อนเรียนให้ครบเพื่อเปิดบทเรียน" }, {
    status: 409,
    headers: { "Cache-Control": "no-store" },
  });
}

function parseJson(value: string | null, fallback: unknown) {
  try { return value ? JSON.parse(value) : fallback; } catch { return fallback; }
}

function publicLesson(lesson: Lesson | null) {
  if (!lesson) return null;
  return { ...lesson, questions: lesson.questions.map(({ answer, answers, answerText, explanation, rubric, ...question }) => question) };
}

function adaptiveLesson(courseId: string, day: number, previous: PriorResult | null) {
  return withReviewQuestions(lessonFor(courseId, day) ?? null, lessonFor(courseId, day - 1) ?? null, previous);
}

function summarize(lesson: Lesson, answers: Record<string, Answer>, elapsedSeconds: number) {
  const day = lesson.day;
  const details = lesson.questions.map((question) => {
    const submitted = answers[question.id];
    const skipped = !isAnswered(question, submitted);
    return { id: question.id, prompt: question.prompt, part: question.part ?? "แบบฝึก", kind: question.kind ?? "single", topic: question.topic, passage: question.passage, passages: question.passages, caseStudy: question.caseStudy, screen: question.screen, audioText: question.audioText, imageUrl: question.imageUrl, audioUrl: question.audioUrl, selected: submitted?.selected ?? null, selectedMany: submitted?.selectedMany ?? [], text: submitted?.text ?? "", answer: question.answer, answers: question.answers, answerText: question.answerText, items: question.items, regions: question.regions, section: question.section, hasAttachment: false, correct: grade(question, submitted), skipped, guessed: Boolean(submitted?.guessed), note: submitted?.note ?? "", timeSeconds: submitted?.timeSeconds ?? 0, explanation: question.explanation, options: question.options ?? [], rubric: question.rubric ?? [], manualFeedback: "", reviewedAt: null as string | null };
  });
  const answered = details.filter((item) => !item.skipped).length;
  if (answered === 0) return null;
  const correct = details.filter((item) => item.correct === true).length;
  const autoTotal = details.filter((item) => item.correct !== null).length;
  const pendingReview = details.filter((item) => item.correct === null && !item.skipped).length;
  const focus = [...new Set(details.filter((item) => item.skipped || item.correct === false || item.guessed || item.correct === null).map((item) => item.topic))];
  const guessed = details.filter((item) => item.guessed).length;
  return { day, answered, correct, autoTotal, pendingReview, total: details.length, guessed, skipped: details.filter((item) => item.skipped).length, elapsedSeconds, focus, reflectionDone: guessed === 0, details };
}

function makeNextPlan(courseId: string, day: number, result: NonNullable<ReturnType<typeof summarize>>) {
  const next = lessonFor(courseId, day + 1);
  const practice = adaptiveLesson(courseId, day + 1, result);
  const reviewQuestionCount = practice && next ? practice.questions.length - next.questions.length : 0;
  const attention = result.details.filter((item) => item.skipped || item.correct === false || item.correct === null || item.guessed)
    .sort((a, b) => Number(Boolean(b.note)) - Number(Boolean(a.note)) || Number(b.guessed) - Number(a.guessed));
  const review = [...new Set(attention.map((item) => item.topic))].slice(0, 2);
  const topic = review.length ? review.join(" และ ") : "ทวนสั้น ๆ จากวันนี้";
  const reviewNotes = attention.slice(0, 3).map((item) => ({ topic: item.topic, note: [item.note && `ผู้เรียนจดไว้: ${item.note}`, item.manualFeedback && `ผลตรวจ: ${item.manualFeedback}`, `ทวน: ${item.explanation}`].filter(Boolean).join(" · ") }));
  const steps = [
    { title: `ทวน ${topic}`, minutes: review.length ? 15 : 5, description: review.length ? "อ่านเหตุผลของข้อที่ผิดหรือเดา แล้วลองอธิบายเองก่อนดูเฉลย" : "ตอบจากความจำก่อนเปิดเนื้อหา" },
    { title: next ? `เรียน ${next.title}` : "ทวนหัวข้อที่ยังไม่แม่น", minutes: next ? Math.max(15, Math.round(next.duration * 0.4)) : 20, description: next ? next.subtitle : "เลือกจากข้อผิดหรือข้อที่เดาในรอบล่าสุด", sourceUrl: next?.sourceUrl },
    { title: "ทำโจทย์และปิดรอบ", minutes: practice?.quizMinutes ?? 20, description: practice ? `${next?.questions.length ?? 0} ข้อของบทใหม่${reviewQuestionCount ? ` + ${reviewQuestionCount} ข้อทวนจากจุดที่พลาด` : ""} แล้วตรวจเหตุผลหลังส่ง` : "ชุดโจทย์ใหม่สำหรับวันถัดไปยังอยู่ระหว่างเตรียม" },
  ];
  return { day: day + 1, title: next?.title ?? "ทวนและเตรียมบทถัดไป", focus: review, reviewNotes, reason: review.length ? `ตรวจอัตโนมัติถูก ${result.correct}/${result.autoTotal} ข้อ · ข้อที่ต้องตรวจด้วยคน ${result.pendingReview} ข้อ · ทวน ${topic}` : `ตรวจอัตโนมัติถูก ${result.correct}/${result.autoTotal} ข้อ จึงขยับไปบทถัดไป`, steps, ready: Boolean(next) };
}

function lessonForAttempt(courseId: string, day: number, previous: PriorResult | null, row?: { quizStarted: boolean; answersJson: string }) {
  const candidate = adaptiveLesson(courseId, day, previous);
  if (!candidate || !row?.quizStarted) return candidate;
  const saved = parseJson(row.answersJson, {}) as Record<string, unknown>;
  const hasReviewQuestions = Object.keys(saved).some((id) => id.startsWith("review:"));
  return !hasReviewQuestions && candidate.questions.some((question) => question.id.startsWith("review:"))
    ? lessonFor(courseId, day) ?? null : candidate;
}

export async function GET(request: Request) {
  if (!(await isAuthorized(request))) return NextResponse.json({ error: "ต้องกรอกรหัสก่อน" }, { status: 401 });
  const url = new URL(request.url);
  const learnerId = url.searchParams.get("learner") ?? "";
  const courseId = url.searchParams.get("course") ?? "";
  if (learnerId !== siteLearnerId()) return NextResponse.json({ error: "ไม่พบผู้เรียน" }, { status: 404 });
  if (!validPair(learnerId, courseId)) return NextResponse.json({ error: "ไม่พบวิชา" }, { status: 400 });
  const pretest = await requiredHsk4Pretest(learnerId, courseId);
  if (pretest) return lockedForPretest(pretest);
  const rows = await getDb().select().from(attempts).where(and(eq(attempts.learnerId, learnerId), eq(attempts.courseId, courseId)));
  const [modulePlan] = await getDb().select().from(modulePlans).where(eq(modulePlans.id, `${learnerId}:${courseId}`)).limit(1);
  const sorted = rows.sort((a, b) => a.day - b.day);
  const currentDay = lessons[courseId].find((lesson) => !sorted.some((row) => row.day === lesson.day && row.status === "completed"))?.day ?? null;
  const row = sorted.find((item) => item.day === currentDay);
  const lastCompleted = [...sorted].reverse().find((item) => item.status === "completed");
  const previousResult = (day: number) => {
    const previous = sorted.find((item) => item.day === day - 1 && item.status === "completed");
    return previous ? parseJson(previous.resultJson, null) as PriorResult | null : null;
  };
  const currentLesson = currentDay ? lessonForAttempt(courseId, currentDay, previousResult(currentDay), row) : null;
  const roadmap = lessons[courseId].map((lesson) => {
    const attempt = sorted.find((item) => item.day === lesson.day);
    const prepared = lessonForAttempt(courseId, lesson.day, previousResult(lesson.day), attempt);
    return { day: lesson.day, title: lesson.title, subtitle: lesson.subtitle, duration: lesson.duration, quizMinutes: prepared?.quizMinutes ?? lesson.quizMinutes, questionCount: prepared?.questions.length ?? lesson.questions.length, reviewQuestionCount: Math.max(0, (prepared?.questions.length ?? lesson.questions.length) - lesson.questions.length), scheduledOn: modulePlan ? studyDate(modulePlan.startedOn, lesson.day) : null, completedAt: attempt?.status === "completed" ? attempt.completedAt ?? attempt.updatedAt : null, status: attempt?.status === "completed" ? "completed" : lesson.day === currentDay ? "current" : "upcoming" };
  });
  return NextResponse.json({ currentDay, lesson: publicLesson(currentLesson), progress: row ? { answers: parseJson(row.answersJson, {}), elapsedSeconds: row.elapsedSeconds, quizStarted: row.quizStarted, maxReached: row.maxReached, status: row.status } : null, lastResult: lastCompleted ? parseJson(lastCompleted.resultJson, null) : null, nextPlan: lastCompleted ? parseJson(lastCompleted.nextPlanJson, null) : null, completedDays: sorted.filter((item) => item.status === "completed").map((item) => item.day), roadmap, startedOn: modulePlan?.startedOn ?? null }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!(await isAuthorized(request))) return NextResponse.json({ error: "ต้องกรอกรหัสก่อน" }, { status: 401 });
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const learnerId = typeof body?.learnerId === "string" ? body.learnerId : "";
  const courseId = typeof body?.courseId === "string" ? body.courseId : "";
  if (learnerId !== siteLearnerId()) return NextResponse.json({ error: "ไม่พบผู้เรียน" }, { status: 404 });
  const day = Number(body?.day);
  const action = typeof body?.action === "string" ? body.action : "";
  if (!validPair(learnerId, courseId)) return NextResponse.json({ error: "ไม่พบวิชา" }, { status: 400 });
  const pretest = await requiredHsk4Pretest(learnerId, courseId);
  if (pretest) return lockedForPretest(pretest);
  if (action === "startModule") {
    await getDb().insert(modulePlans).values({ id: `${learnerId}:${courseId}`, learnerId, courseId, startedOn: bangkokToday() }).onConflictDoNothing();
    return NextResponse.json({ saved: true });
  }
  if (!lessonFor(courseId, day) || !["save", "complete", "reflect", "review"].includes(action)) return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  const id = `${learnerId}:${courseId}:${day}`;
  const db = getDb();
  const existing = await db.select().from(attempts).where(eq(attempts.id, id)).limit(1);
  const priorRows = day > 1 ? await db.select().from(attempts).where(eq(attempts.id, `${learnerId}:${courseId}:${day - 1}`)).limit(1) : [];
  const previousResult = priorRows[0]?.status === "completed" ? parseJson(priorRows[0].resultJson, null) as PriorResult | null : null;
  const lesson = lessonForAttempt(courseId, day, previousResult, existing[0])!;
  if (action === "review") {
    const row = existing[0];
    if (!row || row.status !== "completed") return NextResponse.json({ error: "ยังไม่ได้ส่งข้อสอบ" }, { status: 409 });
    const result = parseJson(row.resultJson, null) as NonNullable<ReturnType<typeof summarize>> | null;
    const questionId = typeof body?.questionId === "string" ? body.questionId : "";
    const verdict = body?.verdict;
    const question = lesson.questions.find((item) => item.id === questionId);
    const detail = result?.details.find((item) => item.id === questionId);
    if (!result || !question || !detail || detail.skipped || !["written", "paper", "checklist"].includes(question.kind ?? "") || !["met", "needs_practice"].includes(String(verdict))) return NextResponse.json({ error: "ตรวจข้อนี้ไม่ได้" }, { status: 400 });
    detail.correct = verdict === "met";
    detail.manualFeedback = typeof body?.feedback === "string" ? body.feedback.trim().slice(0, 1500) : "";
    detail.reviewedAt = new Date().toISOString();
    result.pendingReview = result.details.filter((item) => item.correct === null && !item.skipped).length;
    result.focus = [...new Set(result.details.filter((item) => item.skipped || item.correct === false || item.guessed || item.correct === null).map((item) => item.topic))];
    const nextPlan = makeNextPlan(courseId, day, result);
    await db.update(attempts).set({ resultJson: JSON.stringify(result), nextPlanJson: JSON.stringify(nextPlan), updatedAt: new Date().toISOString() }).where(eq(attempts.id, id));
    return NextResponse.json({ saved: true, result, nextPlan }, { headers: { "Cache-Control": "no-store" } });
  }
  if (action === "reflect") {
    const row = existing[0];
    if (!row || row.status !== "completed") return NextResponse.json({ error: "ยังไม่ได้ส่งข้อสอบ" }, { status: 409 });
    const result = parseJson(row.resultJson, null) as NonNullable<ReturnType<typeof summarize>> | null;
    if (!result) return NextResponse.json({ error: "ไม่พบผลข้อสอบ" }, { status: 409 });
    const storedAnswers = parseJson(row.answersJson, {}) as Record<string, unknown>;
    const notes = body?.notes && typeof body.notes === "object" && !Array.isArray(body.notes) ? body.notes as Record<string, unknown> : {};
    for (const detail of result.details) {
      if (!detail.guessed) continue;
      const question = lesson.questions.find((item) => item.id === detail.id);
      if (!question) continue;
      const submittedNote = notes[detail.id];
      const note = typeof submittedNote === "string" ? submittedNote.trim().slice(0, 1500) : detail.note;
      detail.note = note;
      storedAnswers[detail.id] = { ...normalizeAnswer(question, storedAnswers[detail.id]), note };
    }
    result.reflectionDone = true;
    const nextPlan = makeNextPlan(courseId, day, result);
    await db.update(attempts).set({ answersJson: JSON.stringify(storedAnswers), resultJson: JSON.stringify(result), nextPlanJson: JSON.stringify(nextPlan), updatedAt: new Date().toISOString() }).where(eq(attempts.id, id));
    return NextResponse.json({ saved: true, result, nextPlan }, { headers: { "Cache-Control": "no-store" } });
  }
  const raw = body?.answers && typeof body.answers === "object" && !Array.isArray(body.answers) ? body.answers as Record<string, unknown> : {};
  const answers: Record<string, Answer> = {};
  for (const question of lesson.questions) answers[question.id] = normalizeAnswer(question, raw[question.id]);
  const elapsedSeconds = Math.min(86400, Math.max(0, Math.floor(Number(body?.elapsedSeconds) || 0)));
  const quizStarted = body?.quizStarted === true;
  const maxReached = Math.min(lesson.questions.length - 1, Math.max(0, Math.floor(Number(body?.maxReached) || 0)));
  if (existing[0]?.status === "completed") return NextResponse.json({ error: "รอบนี้ส่งแล้ว" }, { status: 409 });
  const result = action === "complete" ? summarize(lesson, answers, elapsedSeconds) : null;
  if (action === "complete" && (!quizStarted || !result)) return NextResponse.json({ error: "เริ่มข้อสอบและตอบอย่างน้อยหนึ่งข้อก่อนส่ง" }, { status: 400 });
  const nextPlan = result ? makeNextPlan(courseId, day, result) : null;
  const now = new Date().toISOString();
  const values = { id, learnerId, courseId, day, answersJson: JSON.stringify(answers), elapsedSeconds, quizStarted, maxReached, status: result ? "completed" : "in_progress", resultJson: result ? JSON.stringify(result) : null, nextPlanJson: nextPlan ? JSON.stringify(nextPlan) : null, completedAt: result ? now : null, updatedAt: now };
  await db.insert(attempts).values(values).onConflictDoUpdate({ target: attempts.id, set: values });
  return NextResponse.json({ saved: true, result, nextPlan }, { headers: { "Cache-Control": "no-store" } });
}
