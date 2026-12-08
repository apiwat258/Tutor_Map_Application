import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { attempts, flashcards } from "@/db/schema";
import { isAuthorized, siteLearnerId } from "@/lib/auth";
import { courses, learners } from "@/lib/catalog";
import { lessonFor } from "@/lib/content";
import { deckForCourse, decks, examCardFront, scheduleReview, starterCards, type DeckId, type ReviewRating } from "@/lib/flashcards";
import type { Question } from "@/lib/assessment";

export const dynamic = "force-dynamic";

function validDeck(learnerId: string, deckId: string): deckId is DeckId {
  return decks.some((deck) => deck.id === deckId && deck.learnerId === learnerId);
}

function correctAnswer(question: Question) {
  const options = question.options ?? [];
  if (question.kind === "multiple" || question.kind === "order") return (question.answers ?? []).map((index) => options[index]).join(question.kind === "order" ? " → " : " · ");
  if (question.kind === "match") return (question.items ?? []).map((item, index) => `${item} → ${options[question.answers?.[index] ?? -1] ?? "—"}`).join(" · ");
  if (question.kind === "fill") return question.answerText?.join(" / ") ?? "";
  if (question.kind === "hotspot") return question.regions?.[question.answer ?? -1]?.label ?? "";
  return options[question.answer ?? -1] ?? "";
}

export async function GET(request: Request) {
  if (!(await isAuthorized(request))) return Response.json({ error: "ต้องกรอกรหัสก่อน" }, { status: 401 });
  const learnerId = new URL(request.url).searchParams.get("learner") ?? "";
  if (learnerId !== await siteLearnerId(request)) return Response.json({ error: "ไม่พบผู้เรียน" }, { status: 404 });
  if (!learners.some((learner) => learner.id === learnerId)) return Response.json({ error: "ไม่พบผู้เรียน" }, { status: 400 });
  const cards = await getDb().select().from(flashcards).where(eq(flashcards.learnerId, learnerId));
  return Response.json({ cards: cards.sort((a, b) => a.dueAt.localeCompare(b.dueAt)) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!(await isAuthorized(request))) return Response.json({ error: "ต้องกรอกรหัสก่อน" }, { status: 401 });
  if (request.headers.get("origin") !== new URL(request.url).origin) return Response.json({ error: "Invalid origin" }, { status: 403 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const learnerId = typeof body?.learnerId === "string" ? body.learnerId : "";
  if (learnerId !== await siteLearnerId(request)) return Response.json({ error: "ไม่พบผู้เรียน" }, { status: 404 });
  const deckId = typeof body?.deckId === "string" ? body.deckId : "";
  const action = typeof body?.action === "string" ? body.action : "";
  if (!validDeck(learnerId, deckId)) return Response.json({ error: "ไม่พบชุดการ์ด" }, { status: 400 });
  const db = getDb();
  const now = new Date().toISOString();

  if (action === "create") {
    const front = typeof body?.front === "string" ? body.front.trim() : "";
    const back = typeof body?.back === "string" ? body.back.trim() : "";
    if (!front || !back || front.length > 500 || back.length > 1000) return Response.json({ error: "กรอกด้านหน้าและหลังการ์ด (ไม่เกิน 500/1,000 ตัวอักษร)" }, { status: 400 });
    await db.insert(flashcards).values({ id: crypto.randomUUID(), learnerId, deckId, front, back, source: "manual", dueAt: now, createdAt: now, updatedAt: now });
    return Response.json({ saved: true });
  }

  if (action === "seed") {
    const values = starterCards[deckId].map((item, index) => ({ id: `${learnerId}:${deckId}:starter:${index}`, learnerId, deckId, front: item.front, back: item.back, source: "starter", dueAt: now, createdAt: now, updatedAt: now }));
    await db.insert(flashcards).values(values).onConflictDoNothing();
    return Response.json({ saved: true });
  }

  if (action === "review" || action === "delete") {
    const cardId = typeof body?.cardId === "string" ? body.cardId : "";
    const [card] = await db.select().from(flashcards).where(and(eq(flashcards.id, cardId), eq(flashcards.learnerId, learnerId), eq(flashcards.deckId, deckId))).limit(1);
    if (!card) return Response.json({ error: "ไม่พบการ์ด" }, { status: 404 });
    if (action === "delete") {
      await db.delete(flashcards).where(eq(flashcards.id, cardId));
      return Response.json({ saved: true });
    }
    const rating = body?.rating;
    if (!["again", "hard", "good", "easy"].includes(String(rating))) return Response.json({ error: "เลือกระดับความจำก่อน" }, { status: 400 });
    const schedule = scheduleReview(card, rating as ReviewRating, new Date(now));
    await db.update(flashcards).set({ ...schedule, updatedAt: now }).where(eq(flashcards.id, cardId));
    return Response.json({ saved: true, dueAt: schedule.dueAt });
  }

  if (action === "fromResult") {
    const courseId = typeof body?.courseId === "string" ? body.courseId : "";
    const day = Number(body?.day);
    if (!courses.some((course) => course.id === courseId && course.learnerId === learnerId) || deckForCourse(courseId) !== deckId || !Number.isInteger(day)) return Response.json({ error: "ไม่พบผลสอบ" }, { status: 400 });
    const [attempt] = await db.select().from(attempts).where(eq(attempts.id, `${learnerId}:${courseId}:${day}`)).limit(1);
    const lesson = lessonFor(courseId, day);
    if (!attempt || attempt.status !== "completed" || !lesson) return Response.json({ error: "ส่งข้อสอบก่อนสร้างการ์ด" }, { status: 409 });
    const result = JSON.parse(attempt.resultJson ?? "null") as { details?: { id: string; correct: boolean | null; guessed: boolean }[] } | null;
    const weakIds = new Set(result?.details?.filter((detail) => detail.correct === false || detail.guessed).map((detail) => detail.id) ?? []);
    const values = lesson.questions.flatMap((question) => {
      if (!weakIds.has(question.id) || ["written", "paper", "checklist"].includes(question.kind ?? "")) return [];
      const front = examCardFront(question);
      const answer = correctAnswer(question);
      if (!front || !answer) return [];
      return [{
        id: `${learnerId}:${courseId}:${day}:card:${question.id}`, learnerId, deckId,
        front, back: `${answer}\n\n${question.explanation}`.slice(0, 1000),
        source: "exam", dueAt: now, createdAt: now, updatedAt: now,
      }];
    });
    const existingCards = await db.select({ id: flashcards.id }).from(flashcards).where(and(eq(flashcards.learnerId, learnerId), eq(flashcards.deckId, deckId)));
    const existingIds = new Set(existingCards.map((card) => card.id));
    const fresh = values.filter((card) => !existingIds.has(card.id));
    if (fresh.length) await db.insert(flashcards).values(fresh).onConflictDoNothing();
    return Response.json({ saved: true, count: fresh.length });
  }

  return Response.json({ error: "คำสั่งไม่ถูกต้อง" }, { status: 400 });
}
