import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { customExams, learningExamLinks, studyExamLinks } from "@/db/schema";
import { isAuthorized, siteLearnerId } from "@/lib/auth";
import { examAccess } from "@/lib/study";

export const dynamic = "force-dynamic";

const safeId = (value: string) => /^[a-zA-Z0-9_-]{1,80}$/.test(value);
const key = (examId: string, questionId: string, type: string) => `custom-exams/${examId}/${questionId}/${type}`;

async function validExam(request: Request, id: string, writable = false) {
  if (!safeId(id)) return false;
  const [row] = await getDb().select({ id: customExams.id, learnerId: customExams.learnerId, status: customExams.status }).from(customExams).where(eq(customExams.id, id)).limit(1);
  if (!row || row.learnerId !== await siteLearnerId(request) || (writable && row.status === "archived")) return false;
  if (!(await examAccess(id, row.learnerId)).allowed) return false;
  if (writable) {
    const [assignment] = await getDb().select({ examId: studyExamLinks.examId }).from(studyExamLinks).where(eq(studyExamLinks.examId, id)).limit(1);
    const [structuredAssignment] = assignment ? [] : await getDb().select({ examId: learningExamLinks.examId }).from(learningExamLinks).where(eq(learningExamLinks.examId, id)).limit(1);
    if (assignment || structuredAssignment) return false;
  }
  return true;
}

export async function GET(request: Request) {
  if (!(await isAuthorized(request))) return new Response("Unauthorized", { status: 401 });
  const url = new URL(request.url);
  const examId = url.searchParams.get("exam") ?? "";
  const questionId = url.searchParams.get("question") ?? "";
  const type = url.searchParams.get("type") ?? "";
  const digest = url.searchParams.get("sha256");
  if (!safeId(questionId) || !["image", "audio"].includes(type) || !(await validExam(request, examId))) return new Response("Not found", { status: 404 });
  if (digest && (type !== "audio" || !/^[a-f0-9]{64}$/.test(digest))) return new Response("Not found", { status: 404 });
  if (!env.BUCKET) return new Response("Storage unavailable", { status: 503 });
  const object = await env.BUCKET.get(`${key(examId, questionId, type)}${digest ? `/${digest}` : ""}`);
  if (!object) return new Response("Not found", { status: 404 });
  return new Response(object.body, { headers: { "Content-Type": object.httpMetadata?.contentType ?? "application/octet-stream", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}

export async function POST(request: Request) {
  if (!(await isAuthorized(request))) return Response.json({ error: "ต้องกรอกรหัสก่อน" }, { status: 401 });
  if (request.headers.get("origin") !== new URL(request.url).origin) return Response.json({ error: "Invalid origin" }, { status: 403 });
  const form = await request.formData().catch(() => null);
  const examId = String(form?.get("examId") ?? "");
  const questionId = String(form?.get("questionId") ?? "");
  const type = String(form?.get("type") ?? "");
  const file = form?.get("file");
  if (!safeId(questionId) || !["image", "audio"].includes(type) || !(await validExam(request, examId, true))) return Response.json({ error: "ไม่พบแบบทดสอบหรือข้อสอบ" }, { status: 400 });
  const allowed = type === "image" ? ["image/jpeg", "image/png", "image/webp"] : ["audio/mpeg", "audio/mp4", "audio/wav", "audio/webm", "audio/ogg"];
  const limit = type === "image" ? 5_000_000 : 15_000_000;
  if (!(file instanceof File) || !allowed.includes(file.type) || file.size < 1 || file.size > limit) return Response.json({ error: type === "image" ? "ใช้ JPG, PNG หรือ WebP ไม่เกิน 5 MB" : "ใช้ MP3, M4A, WAV, WebM หรือ OGG ไม่เกิน 15 MB" }, { status: 400 });
  if (!env.BUCKET) return Response.json({ error: "ที่เก็บไฟล์ยังไม่พร้อม" }, { status: 503 });
  await env.BUCKET.put(key(examId, questionId, type), await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  return Response.json({ url: `/api/exams/media?exam=${encodeURIComponent(examId)}&question=${encodeURIComponent(questionId)}&type=${type}&v=${Date.now()}` });
}
