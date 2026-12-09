import { env } from "cloudflare:workers";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { customExamAttempts } from "@/db/schema";
import { isAuthorized, siteLearnerId } from "@/lib/auth";
import type { CustomExam } from "@/lib/custom-exams";

export const dynamic = "force-dynamic";
const safeId = (value: string) => /^[a-zA-Z0-9_-]{1,80}$/.test(value);
const key = (attemptId: string, questionId: string) => `custom-answers/${attemptId}/${questionId}`;

async function completedPaper(request: Request, attemptId: string, questionId: string) {
  if (!safeId(attemptId) || !safeId(questionId)) return null;
  const [row] = await getDb().select().from(customExamAttempts).where(eq(customExamAttempts.id, attemptId)).limit(1);
  if (!row || row.learnerId !== await siteLearnerId(request) || row.status !== "completed") return null;
  const exam = JSON.parse(row.examJson) as CustomExam;
  return exam.questions.some((question) => question.id === questionId && question.kind === "paper") ? row : null;
}

export async function GET(request: Request) {
  if (!(await isAuthorized(request))) return new Response("Unauthorized", { status: 401 });
  const url = new URL(request.url);
  const attemptId = url.searchParams.get("attempt") ?? "";
  const questionId = url.searchParams.get("question") ?? "";
  const row = await completedPaper(request, attemptId, questionId);
  if (!row) return new Response("Not found", { status: 404 });
  if (!env.BUCKET) return new Response("Storage unavailable", { status: 503 });
  const result = JSON.parse(row.resultJson ?? "null") as { details?: { id: string; attachmentKey?: string }[] } | null;
  const storedKey = result?.details?.find((item) => item.id === questionId)?.attachmentKey;
  const prefix = key(attemptId, questionId);
  const object = await env.BUCKET.get(storedKey?.startsWith(`${prefix}/`) ? storedKey : prefix);
  if (!object) return new Response("Not found", { status: 404 });
  return new Response(object.body, { headers: { "Content-Type": object.httpMetadata?.contentType ?? "image/jpeg", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}

export async function POST(request: Request) {
  if (!(await isAuthorized(request))) return Response.json({ error: "ต้องกรอกรหัสก่อน" }, { status: 401 });
  if (request.headers.get("origin") !== new URL(request.url).origin) return Response.json({ error: "Invalid origin" }, { status: 403 });
  const form = await request.formData().catch(() => null);
  const attemptId = String(form?.get("attemptId") ?? "");
  const questionId = String(form?.get("questionId") ?? "");
  const file = form?.get("file");
  const row = await completedPaper(request, attemptId, questionId);
  if (!row) return Response.json({ error: "ส่งข้อสอบก่อนแนบภาพ" }, { status: 409 });
  if (!(file instanceof File) || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size < 1 || file.size > 5_000_000) return Response.json({ error: "ใช้ JPG, PNG หรือ WebP ไม่เกิน 5 MB" }, { status: 400 });
  if (!env.BUCKET) return Response.json({ error: "ที่เก็บภาพยังไม่พร้อม" }, { status: 503 });
  const result = JSON.parse(row.resultJson ?? "null") as { details?: { id: string; hasAttachment?: boolean; attachmentKey?: string }[] } | null;
  const detail = result?.details?.find((item) => item.id === questionId);
  if (!detail) return Response.json({ error: "ไม่พบผลคำตอบ" }, { status: 409 });
  const objectKey = `${key(attemptId, questionId)}/${crypto.randomUUID()}`;
  await env.BUCKET.put(objectKey, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  detail.hasAttachment = true;
  detail.attachmentKey = objectKey;
  const [saved] = await getDb().update(customExamAttempts).set({ resultJson: JSON.stringify(result), revision: row.revision + 1, updatedAt: new Date().toISOString() }).where(and(eq(customExamAttempts.id, attemptId), eq(customExamAttempts.revision, row.revision))).returning({ id: customExamAttempts.id });
  if (!saved) {
    await env.BUCKET.delete(objectKey);
    return Response.json({ error: "ผลสอบมีการเปลี่ยนแปลง กรุณาลองแนบอีกครั้ง" }, { status: 409 });
  }
  return Response.json({ saved: true });
}
