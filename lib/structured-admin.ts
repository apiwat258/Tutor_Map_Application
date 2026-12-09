import { and, eq, isNull, sql } from "drizzle-orm";
import { env } from "cloudflare:workers";
import { z } from "zod";
import { getDb } from "@/db";
import { customExamAttempts, customExams, learningChapters, learningExamLinks, learningLessonProgress, learningLessons, studyExamLinks, studyModules } from "@/db/schema";
import { publishErrors, sanitizeExam } from "@/lib/custom-exams";
import { optionalStudyDate } from "@/lib/study-validation";
import { audioDigest, decodeExamMp3, MAX_EXAM_AUDIO_BYTES } from "@/lib/exam-audio";

const learner = z.enum(["mark", "sister"]);
const id = z.string().trim().min(1).max(80).regex(/^[A-Za-z0-9_-]+$/);
const target = { learnerId: learner, moduleId: id };
const resources = z.array(z.object({ title: z.string().trim().min(1).max(160), url: z.string().url().max(1200).refine((value) => value.startsWith("https://")) })).max(20);
const chapterInput = z.object({ ...target, id, position: z.number().int().min(1).max(1000), title: z.string().trim().min(1).max(160), description: z.string().trim().max(1000).optional(), goal: z.string().trim().min(1).max(500) });
const lessonInput = z.object({ ...target, chapterId: id, id, position: z.number().int().min(1).max(1000), title: z.string().trim().min(1).max(160), goal: z.string().trim().min(1).max(500), resources: resources.optional(), practice: z.string().trim().max(3000).optional(), scheduledOn: optionalStudyDate });
const examInput = z.object({
  ...target, chapterId: id, lessonId: id.nullable(), id, passPercent: z.number().int().min(1).max(100).nullable().optional(),
  exam: z.object({ title: z.string().trim().min(1).max(160), description: z.string().max(1000).optional(), minutes: z.number().int().min(0).max(360), enforceQuestionTime: z.boolean().optional(), questions: z.array(z.object({ id }).passthrough()).min(1).max(500) }),
});

const idProperty = { type: "string", description: "Stable unique ID using letters, numbers, _ or -; reuse for safe retries." };
const learnerProperty = { type: "string", enum: ["mark", "sister"] };

export function structuredToolDefinitions(questionSchema: object) {
  return [
    { name: "get_learning_rules", description: "Read mandatory learning structure and authoring rules before adding lessons. Do not fabricate sources or claim missing work is ready.", inputSchema: { type: "object", properties: {} } },
    { name: "save_chapter", description: "Create or update a structured chapter. In a legacy module it follows all existing days; old content and progress are preserved. Use stable IDs and positions.", inputSchema: { type: "object", properties: { learnerId: learnerProperty, moduleId: idProperty, id: idProperty, position: { type: "integer" }, title: { type: "string" }, description: { type: "string" }, goal: { type: "string" } }, required: ["learnerId", "moduleId", "id", "position", "title", "goal"] } },
    { name: "save_sublesson", description: "Create or update a sublesson with real HTTPS resources supplied by the user or created at their request, and practice instructions. Missing sections remain pending. Learners confirm practice completion themselves.", inputSchema: { type: "object", properties: { learnerId: learnerProperty, moduleId: idProperty, chapterId: idProperty, id: idProperty, position: { type: "integer" }, title: { type: "string" }, goal: { type: "string" }, resources: { type: "array", items: { type: "object", properties: { title: { type: "string" }, url: { type: "string" } }, required: ["title", "url"] } }, practice: { type: "string" }, scheduledOn: { type: ["string", "null"] } }, required: ["learnerId", "moduleId", "chapterId", "id", "position", "title", "goal"] } },
    { name: "save_chapter_exam", description: "Create or update a structured assessment. lessonId identifies a sublesson quiz; null means the chapter final, which must be timed and have a 1–100 passPercent. Supply stable question IDs; preserve existing questions when editing. Do not reveal keys before an independent attempt.", inputSchema: { type: "object", properties: { learnerId: learnerProperty, moduleId: idProperty, chapterId: idProperty, lessonId: { type: ["string", "null"] }, id: idProperty, passPercent: { type: ["integer", "null"] }, exam: { type: "object", properties: { title: { type: "string" }, description: { type: "string" }, minutes: { type: "integer" }, enforceQuestionTime: { type: "boolean" }, questions: { type: "array", items: questionSchema } }, required: ["title", "minutes", "questions"] } }, required: ["learnerId", "moduleId", "chapterId", "lessonId", "id", "exam"] } },
    { name: "upload_exam_audio", description: "Upload a verified MP3 (up to 3 MB) for a learner's exam question before saving the exam. Pass the raw file as base64; returns an immutable audioUrl for the question. Does not change an exam or existing attempts.", inputSchema: { type: "object", properties: { learnerId: learnerProperty, moduleId: idProperty, examId: idProperty, questionId: idProperty, audioBase64: { type: "string", description: "Base64-encoded MP3 bytes without a data URL prefix." } }, required: ["learnerId", "moduleId", "examId", "questionId", "audioBase64"] } },
  ];
}

async function structuredModule(moduleId: string, learnerId: string) {
  const [module] = await getDb().select().from(studyModules).where(and(eq(studyModules.id, moduleId), eq(studyModules.learnerId, learnerId))).limit(1);
  if (!module) throw new Error("ไม่พบโมดูลของผู้เรียน");
  return module;
}

async function chapterFor(moduleId: string, chapterId: string) {
  const [chapter] = await getDb().select().from(learningChapters).where(and(eq(learningChapters.id, chapterId), eq(learningChapters.moduleId, moduleId))).limit(1);
  if (!chapter) throw new Error("ไม่พบบทในโมดูล");
  return chapter;
}

export async function hasStructuredProgress(moduleId: string, learnerId: string) {
  const db = getDb();
  const [progress] = await db.select({ id: learningLessonProgress.lessonId }).from(learningLessonProgress)
    .innerJoin(learningLessons, eq(learningLessonProgress.lessonId, learningLessons.id))
    .innerJoin(learningChapters, eq(learningLessons.chapterId, learningChapters.id))
    .where(and(eq(learningChapters.moduleId, moduleId), eq(learningLessonProgress.learnerId, learnerId))).limit(1);
  if (progress) return true;
  const [attempt] = await db.select({ id: customExamAttempts.id }).from(customExamAttempts)
    .innerJoin(learningExamLinks, eq(customExamAttempts.examId, learningExamLinks.examId))
    .where(and(eq(learningExamLinks.moduleId, moduleId), eq(customExamAttempts.learnerId, learnerId))).limit(1);
  return Boolean(attempt);
}

export async function runStructuredTool(name: string, raw: unknown): Promise<unknown> {
  if (name === "get_learning_rules") return {
    structure: "module → chapters → sublessons (resources, practice, quiz) → timed chapter final",
    rules: ["Create only what the user requested. Use real resources supplied by the user or created at their request; missing parts remain pending.", "Pretest is optional, untimed, no passing score, and requires every answer or uncertainty mark.", "Unlock sublessons in order after content, self-confirmed practice, and quiz; unlock the next chapter after its timed final meets the pass score.", "Practice is self-confirmed, not automatically assessed by AI.", "Use stable IDs and preserve existing results and active attempts. Do not reveal answer keys before independent attempts.", "Legacy days are preserved; newly added chapters in a legacy module follow all existing days and do not convert them.", "For new synthesized listening audio, use the Learning plugin's standard generator and upload_exam_audio; verify the file and do not overwrite old recordings."],
    tools: ["save_module", "save_chapter", "save_sublesson", "save_chapter_exam", "save_exam for optional pretest", "upload_exam_audio", "get_module"],
  };
  const db = getDb();
  if (name === "upload_exam_audio") {
    const args = z.object({ ...target, examId: id, questionId: id, audioBase64: z.string().max(Math.ceil(MAX_EXAM_AUDIO_BYTES / 3) * 4) }).parse(raw);
    await structuredModule(args.moduleId, args.learnerId);
    const [exam] = await db.select({ learnerId: customExams.learnerId, courseId: customExams.courseId, status: customExams.status }).from(customExams).where(eq(customExams.id, args.examId)).limit(1);
    if (exam && (exam.learnerId !== args.learnerId || exam.courseId !== args.moduleId || exam.status === "archived")) throw new Error("ไม่พบแบบทดสอบของผู้เรียนในโมดูลนี้");
    if (!env.BUCKET) throw new Error("ที่เก็บไฟล์เสียงยังไม่พร้อม");
    const bytes = decodeExamMp3(args.audioBase64);
    const digest = await audioDigest(bytes);
    const objectKey = `custom-exams/${args.examId}/${args.questionId}/audio/${digest}`;
    await env.BUCKET.put(objectKey, bytes, { httpMetadata: { contentType: "audio/mpeg" } });
    const query = new URLSearchParams({ exam: args.examId, question: args.questionId, type: "audio", sha256: digest });
    return { audioUrl: `/api/exams/media?${query}`, bytes: bytes.length, sha256: digest, contentType: "audio/mpeg" };
  }
  if (name === "save_chapter") {
    const args = chapterInput.parse(raw);
    await structuredModule(args.moduleId, args.learnerId);
    const [old] = await db.select().from(learningChapters).where(eq(learningChapters.id, args.id)).limit(1);
    if (old && old.moduleId !== args.moduleId) throw new Error("รหัสบทนี้ใช้งานแล้ว");
    const [samePosition] = await db.select().from(learningChapters).where(and(eq(learningChapters.moduleId, args.moduleId), eq(learningChapters.position, args.position))).limit(1);
    if (samePosition && samePosition.id !== args.id) throw new Error("ลำดับบทนี้มีอยู่แล้ว");
    if (old && old.position !== args.position && await hasStructuredProgress(args.moduleId, args.learnerId)) throw new Error("โมดูลนี้เริ่มเรียนแล้ว จึงยังเปลี่ยนลำดับบทไม่ได้เพื่อรักษาความคืบหน้า");
    if (!old && await hasStructuredProgress(args.moduleId, args.learnerId)) {
      const chapters = await db.select({ position: learningChapters.position }).from(learningChapters).where(eq(learningChapters.moduleId, args.moduleId));
      if (chapters.some((chapter) => chapter.position >= args.position)) throw new Error("โมดูลนี้เริ่มเรียนแล้ว เพิ่มบทใหม่ต่อท้ายได้เท่านั้น");
    }
    const now = new Date().toISOString();
    const [saved] = await db.insert(learningChapters).values({ id: args.id, moduleId: args.moduleId, position: args.position, title: args.title, description: args.description ?? old?.description ?? "", goal: args.goal, createdAt: now, updatedAt: now })
      .onConflictDoUpdate({ target: learningChapters.id, set: { position: args.position, title: args.title, goal: args.goal, ...(args.description === undefined ? {} : { description: args.description }), updatedAt: now }, setWhere: eq(learningChapters.moduleId, args.moduleId) }).returning({ id: learningChapters.id });
    if (!saved) throw new Error("รหัสบทนี้ใช้งานแล้ว");
    return { id: args.id, status: "saved" };
  }
  if (name === "save_sublesson") {
    const args = lessonInput.parse(raw);
    await structuredModule(args.moduleId, args.learnerId); await chapterFor(args.moduleId, args.chapterId);
    const [old] = await db.select().from(learningLessons).where(eq(learningLessons.id, args.id)).limit(1);
    if (old && old.chapterId !== args.chapterId) throw new Error("รหัสบทย่อยนี้ใช้งานแล้ว");
    const [samePosition] = await db.select().from(learningLessons).where(and(eq(learningLessons.chapterId, args.chapterId), eq(learningLessons.position, args.position))).limit(1);
    if (samePosition && samePosition.id !== args.id) throw new Error("ลำดับบทย่อยนี้มีอยู่แล้ว");
    if (old && old.position !== args.position && await hasStructuredProgress(args.moduleId, args.learnerId)) throw new Error("โมดูลนี้เริ่มเรียนแล้ว จึงยังเปลี่ยนลำดับบทย่อยไม่ได้เพื่อรักษาความคืบหน้า");
    if (!old && await hasStructuredProgress(args.moduleId, args.learnerId)) {
      const lessons = await db.select({ position: learningLessons.position }).from(learningLessons).where(eq(learningLessons.chapterId, args.chapterId));
      if (lessons.some((lesson) => lesson.position >= args.position)) throw new Error("โมดูลนี้เริ่มเรียนแล้ว เพิ่มบทย่อยต่อท้ายได้เท่านั้น");
      const [finalLink] = await db.select().from(learningExamLinks).where(and(eq(learningExamLinks.chapterId, args.chapterId), eq(learningExamLinks.kind, "chapter"))).limit(1);
      const [finalAttempt] = finalLink ? await db.select({ id: customExamAttempts.id }).from(customExamAttempts).where(eq(customExamAttempts.examId, finalLink.examId)).limit(1) : [];
      if (finalAttempt) throw new Error("บทนี้เริ่มสอบท้ายบทแล้ว จึงเพิ่มบทย่อยย้อนหลังไม่ได้");
    }
    const [progress] = old ? await db.select().from(learningLessonProgress).where(eq(learningLessonProgress.lessonId, args.id)).limit(1) : [];
    if (progress?.contentDone && args.resources?.length === 0) throw new Error("บทย่อยนี้มีความคืบหน้าแล้ว จึงลบสื่อทั้งหมดไม่ได้");
    if (progress?.practiceDone && args.practice === "") throw new Error("บทย่อยนี้มีความคืบหน้าแล้ว จึงลบแบบฝึกหัดไม่ได้");
    const now = new Date().toISOString();
    const values = { id: args.id, chapterId: args.chapterId, position: args.position, title: args.title, goal: args.goal, resourcesJson: args.resources === undefined ? old?.resourcesJson ?? "[]" : JSON.stringify(args.resources), practice: args.practice ?? old?.practice ?? "", scheduledOn: args.scheduledOn === undefined ? old?.scheduledOn ?? null : args.scheduledOn, createdAt: now, updatedAt: now };
    const changes = { position: args.position, title: args.title, goal: args.goal, ...(args.resources === undefined ? {} : { resourcesJson: JSON.stringify(args.resources) }), ...(args.practice === undefined ? {} : { practice: args.practice }), ...(args.scheduledOn === undefined ? {} : { scheduledOn: args.scheduledOn }), updatedAt: now };
    const [saved] = await db.insert(learningLessons).values(values).onConflictDoUpdate({ target: learningLessons.id, set: changes, setWhere: eq(learningLessons.chapterId, args.chapterId) }).returning({ id: learningLessons.id });
    if (!saved) throw new Error("รหัสบทย่อยนี้ใช้งานแล้ว");
    return { id: args.id, status: "saved", progressPreserved: Boolean(progress) };
  }
  if (name === "save_chapter_exam") {
    const args = examInput.parse(raw);
    await structuredModule(args.moduleId, args.learnerId); await chapterFor(args.moduleId, args.chapterId);
    if (args.lessonId) {
      const [lesson] = await db.select().from(learningLessons).where(and(eq(learningLessons.id, args.lessonId), eq(learningLessons.chapterId, args.chapterId))).limit(1);
      if (!lesson) throw new Error("ไม่พบบทย่อยในบทนี้");
    }
    const [oldLink] = await db.select().from(learningExamLinks).where(eq(learningExamLinks.examId, args.id)).limit(1);
    const [legacyLink] = await db.select().from(studyExamLinks).where(eq(studyExamLinks.examId, args.id)).limit(1);
    const [oldExam] = await db.select().from(customExams).where(eq(customExams.id, args.id)).limit(1);
    if (legacyLink || oldExam && (!oldLink || oldExam.learnerId !== args.learnerId || oldExam.courseId !== args.moduleId)) throw new Error("รหัสชุดข้อสอบนี้ใช้งานแล้ว");
    const kind = args.lessonId ? "lesson" : "chapter";
    if (oldLink && (oldLink.moduleId !== args.moduleId || oldLink.chapterId !== args.chapterId || oldLink.lessonId !== args.lessonId || oldLink.kind !== kind)) throw new Error("ชุดข้อสอบนี้อยู่ในตำแหน่งอื่น");
    const passPercent = args.passPercent === undefined ? oldLink?.passPercent ?? null : args.passPercent;
    if (!args.lessonId && (args.exam.minutes < 1 || passPercent === null)) throw new Error("ข้อสอบท้ายบทต้องจับเวลาและกำหนดคะแนนผ่าน");
    const [attempt] = oldExam ? await db.select({ id: customExamAttempts.id }).from(customExamAttempts).where(eq(customExamAttempts.examId, args.id)).limit(1) : [];
    if (attempt && oldLink && passPercent !== oldLink.passPercent) throw new Error("ชุดนี้มีผลหรือรอบสอบแล้ว จึงเปลี่ยนคะแนนผ่านไม่ได้");
    const exam = sanitizeExam({ ...args.exam, description: args.exam.description ?? oldExam?.description ?? "", enforceQuestionTime: args.exam.enforceQuestionTime ?? oldExam?.enforceQuestionTime ?? false }, args.id, args.learnerId, args.moduleId);
    const errors = publishErrors(exam);
    if (errors.length) throw new Error(errors.slice(0, 6).join(" · "));
    const now = new Date().toISOString();
    const values = { title: exam.title, description: exam.description, minutes: exam.minutes, enforceQuestionTime: exam.enforceQuestionTime, questionsJson: JSON.stringify(exam.questions), status: "published", updatedAt: now };
    const assignment = db.select({
      examId: sql<string>`${args.id}`.as("exam_id"), moduleId: sql<string>`${args.moduleId}`.as("module_id"),
      chapterId: sql<string>`${args.chapterId}`.as("chapter_id"), lessonId: sql<string | null>`${args.lessonId}`.as("lesson_id"),
      kind: sql<string>`${kind}`.as("kind"), passPercent: sql<number | null>`${passPercent}`.as("pass_percent"),
    }).from(customExams).where(and(eq(customExams.id, args.id), eq(customExams.learnerId, args.learnerId), eq(customExams.courseId, args.moduleId)));
    const [savedExam, savedLink] = await db.batch([
      db.insert(customExams).values({ id: args.id, learnerId: args.learnerId, courseId: args.moduleId, ...values, createdAt: now }).onConflictDoUpdate({ target: customExams.id, set: values, setWhere: and(eq(customExams.learnerId, args.learnerId), eq(customExams.courseId, args.moduleId), sql`NOT EXISTS (SELECT 1 FROM ${learningExamLinks} WHERE ${learningExamLinks.examId} = ${args.id} AND (${learningExamLinks.moduleId} <> ${args.moduleId} OR ${learningExamLinks.chapterId} <> ${args.chapterId} OR ${learningExamLinks.lessonId} IS NOT ${args.lessonId} OR ${learningExamLinks.kind} <> ${kind}))`) }).returning({ id: customExams.id }),
      db.insert(learningExamLinks).select(assignment).onConflictDoUpdate({ target: learningExamLinks.examId, set: { passPercent }, setWhere: and(eq(learningExamLinks.moduleId, args.moduleId), eq(learningExamLinks.chapterId, args.chapterId), eq(learningExamLinks.kind, kind), args.lessonId ? eq(learningExamLinks.lessonId, args.lessonId) : isNull(learningExamLinks.lessonId)) }).returning({ id: learningExamLinks.examId }),
    ]);
    if (!savedExam.length || !savedLink.length) throw new Error("ชุดข้อสอบนี้อยู่ในตำแหน่งอื่น");
    return { id: args.id, status: "published", attemptsPreserved: Boolean(attempt) };
  }
  throw new Error("Unknown tool");
}
