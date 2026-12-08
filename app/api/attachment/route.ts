import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { attempts } from "@/db/schema";
import { isAuthorized, siteLearnerId } from "@/lib/auth";
import { courses } from "@/lib/catalog";
import { lessonFor } from "@/lib/content";

export const dynamic = "force-dynamic";

function valid(learnerId: string, courseId: string, day: number, questionId: string) {
  if (!courses.some((course) => course.id === courseId && course.learnerId === learnerId)) return false;
  return lessonFor(courseId, day)?.questions.some((question) => question.id === questionId && question.kind === "paper") ?? false;
}

function key(learnerId: string, courseId: string, day: number, questionId: string) {
  return `answers/${learnerId}/${courseId}/${day}/${questionId}`;
}

async function completed(learnerId: string, courseId: string, day: number) {
  const [row] = await getDb().select().from(attempts).where(eq(attempts.id, `${learnerId}:${courseId}:${day}`)).limit(1);
  return row?.status === "completed" ? row : null;
}

export async function GET(request: Request) {
  if (!(await isAuthorized(request))) return new Response("Unauthorized", { status: 401 });
  const url = new URL(request.url);
  const learnerId = url.searchParams.get("learner") ?? "";
  const courseId = url.searchParams.get("course") ?? "";
  const day = Number(url.searchParams.get("day"));
  const questionId = url.searchParams.get("question") ?? "";
  if (learnerId !== await siteLearnerId(request) || !valid(learnerId, courseId, day, questionId) || !(await completed(learnerId, courseId, day))) return new Response("Not found", { status: 404 });
  if (!env.BUCKET) return new Response("Storage unavailable", { status: 503 });
  const object = await env.BUCKET.get(key(learnerId, courseId, day, questionId));
  if (!object) return new Response("Not found", { status: 404 });
  return new Response(object.body, { headers: { "Content-Type": object.httpMetadata?.contentType ?? "image/jpeg", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}

export async function POST(request: Request) {
  if (!(await isAuthorized(request))) return Response.json({ error: "ต้องกรอกรหัสก่อน" }, { status: 401 });
  if (request.headers.get("origin") !== new URL(request.url).origin) return Response.json({ error: "Invalid origin" }, { status: 403 });
  const form = await request.formData().catch(() => null);
  const learnerId = String(form?.get("learnerId") ?? "");
  const courseId = String(form?.get("courseId") ?? "");
  const day = Number(form?.get("day"));
  const questionId = String(form?.get("questionId") ?? "");
  const file = form?.get("file");
  if (learnerId !== await siteLearnerId(request) || !valid(learnerId, courseId, day, questionId)) return Response.json({ error: "ไม่พบข้อเขียน" }, { status: 400 });
  const row = await completed(learnerId, courseId, day);
  if (!row) return Response.json({ error: "ส่งข้อสอบก่อนแนบภาพ" }, { status: 409 });
  if (!(file instanceof File) || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size < 1 || file.size > 5_000_000) return Response.json({ error: "ใช้ภาพ JPG, PNG หรือ WebP ขนาดไม่เกิน 5 MB" }, { status: 400 });
  if (!env.BUCKET) return Response.json({ error: "ที่เก็บภาพยังไม่พร้อม" }, { status: 503 });
  const result = JSON.parse(row.resultJson ?? "null") as { details?: { id: string; hasAttachment?: boolean }[] } | null;
  const detail = result?.details?.find((item) => item.id === questionId);
  if (!detail) return Response.json({ error: "ไม่พบผลข้อสอบ" }, { status: 409 });
  await env.BUCKET.put(key(learnerId, courseId, day, questionId), await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  detail.hasAttachment = true;
  await getDb().update(attempts).set({ resultJson: JSON.stringify(result), updatedAt: new Date().toISOString() }).where(eq(attempts.id, row.id));
  return Response.json({ saved: true });
}
