import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { customExamAttempts, customExams, learningExamLinks, studyDays, studyExamLinks, studyModules } from "@/db/schema";
import { publishErrors, sanitizeExam } from "@/lib/custom-exams";
import { getStudyModule, listStudyModules, parseResult } from "@/lib/study";
import { optionalStudyDate } from "@/lib/study-validation";
import { hasStructuredProgress, runStructuredTool, structuredToolDefinitions } from "@/lib/structured-admin";

const learner = z.enum(["mark", "sister"]);
const id = z.string().trim().min(1).max(80).regex(/^[A-Za-z0-9_-]+$/);
const date = optionalStudyDate;
const moduleInput = z.object({ learnerId: learner, id, title: z.string().trim().min(1).max(120), goal: z.string().max(500).optional(), targetDate: date });
const dayInput = z.object({
  learnerId: learner, moduleId: id, id: id.optional(), position: z.number().int().min(1).max(1000),
  title: z.string().trim().min(1).max(160), description: z.string().max(1000).optional(), scheduledOn: date,
  resources: z.array(z.object({ title: z.string().trim().min(1).max(160), url: z.string().url().max(1200).refine((url) => url.startsWith("https://")) })).max(20).optional(),
});
const examInput = z.object({
  learnerId: learner, moduleId: id, id: id.optional(), dayId: id.nullable(),
  passPercent: z.number().int().min(1).max(100).nullable().optional(),
  exam: z.object({ title: z.string().min(1).max(160), description: z.string().max(1000).optional(), minutes: z.number().int().min(0).max(360), enforceQuestionTime: z.boolean().optional(), questions: z.array(z.unknown()).min(1).max(500) }),
});

const questionSchema = {
  type: "object",
  description: "Use stable question IDs when updating. Answers use zero-based option indices. Timed exams require a positive targetSeconds on each question.",
  properties: {
    id: { type: "string" }, kind: { type: "string", enum: ["single", "multiple", "reading", "listening", "written", "fill", "order", "match", "hotspot", "screen", "checklist", "paper"] },
    topic: { type: "string" }, prompt: { type: "string" }, options: { type: "array", items: { type: "string" } },
    answer: { type: "integer" }, answers: { type: "array", items: { type: "integer" } }, answerText: { type: "array", items: { type: "string" } },
    items: { type: "array", items: { type: "string" } }, explanation: { type: "string" }, rubric: { type: "array", items: { type: "string" } },
    targetSeconds: { type: "integer" }, section: { type: "string" }, sectionMinutes: { type: "integer" }, part: { type: "string" },
    groupId: { type: "string" }, audioOnlyOptions: { type: "boolean" },
    passage: { type: "string" }, audioText: { type: "string" }, audioUrl: { type: "string" }, imageUrl: { type: "string" },
    passages: { type: "array", items: { type: "object" } }, caseStudy: { type: "object" }, screen: { type: "object" }, regions: { type: "array", items: { type: "object" } },
  },
  required: ["kind", "topic", "prompt"],
};

export const studyTools = [
  { name: "list_modules", description: "List one learner's study modules.", inputSchema: { type: "object", properties: { learnerId: { type: "string", enum: ["mark", "sister"] } }, required: ["learnerId"] } },
  { name: "get_module", description: "Read roadmap, assignment status, attempts and unlock state for one module.", inputSchema: { type: "object", properties: { learnerId: { type: "string", enum: ["mark", "sister"] }, moduleId: { type: "string" } }, required: ["learnerId", "moduleId"] } },
  { name: "get_results", description: "Read completed exam results, feedback, weak topics and uncertainty. Pass nextOffset to continue through history.", inputSchema: { type: "object", properties: { learnerId: { type: "string", enum: ["mark", "sister"] }, examId: { type: "string" }, offset: { type: "integer", minimum: 0 } }, required: ["learnerId", "examId"] } },
  { name: "get_exam", description: "Read an exam including its questions and answer keys, for authorized plan editing.", inputSchema: { type: "object", properties: { learnerId: { type: "string", enum: ["mark", "sister"] }, examId: { type: "string" } }, required: ["learnerId", "examId"] } },
  { name: "save_module", description: "Create or update a learner's module. New modules use the chapter/sublesson standard: call get_learning_rules, save_chapter, save_sublesson and save_chapter_exam. Supply a stable id for safe retries. Existing legacy modules retain their original format.", inputSchema: { type: "object", properties: { learnerId: { type: "string", enum: ["mark", "sister"] }, id: { type: "string" }, title: { type: "string" }, goal: { type: "string" }, targetDate: { type: ["string", "null"], description: "YYYY-MM-DD or null" } }, required: ["learnerId", "id", "title"] } },
  { name: "save_day", description: "Edit an existing day in a legacy module only. New learning must use save_chapter and save_sublesson; never fabricate a flat day to bypass the standard.", inputSchema: { type: "object", properties: { learnerId: { type: "string", enum: ["mark", "sister"] }, moduleId: { type: "string" }, id: { type: "string" }, position: { type: "integer" }, title: { type: "string" }, description: { type: "string" }, scheduledOn: { type: ["string", "null"] }, resources: { type: "array", items: { type: "object", properties: { title: { type: "string" }, url: { type: "string" } }, required: ["title", "url"] } } }, required: ["learnerId", "moduleId", "position", "title"] } },
  { name: "save_exam", description: "For a structured module use only for its optional untimed pretest (dayId null, minutes 0, no passing score). For sublesson and chapter tests use save_chapter_exam. Legacy day tests remain available. Supply stable IDs and do not expose keys before the attempt.", inputSchema: { type: "object", properties: { learnerId: { type: "string", enum: ["mark", "sister"] }, moduleId: { type: "string" }, id: { type: "string" }, dayId: { type: ["string", "null"] }, passPercent: { type: ["integer", "null"] }, exam: { type: "object", properties: { title: { type: "string" }, description: { type: "string" }, minutes: { type: "integer" }, enforceQuestionTime: { type: "boolean" }, questions: { type: "array", items: questionSchema } }, required: ["title", "minutes", "questions"] } }, required: ["learnerId", "moduleId", "dayId", "exam"] } },
  { name: "remove_exam_from_plan", description: "Remove an exam or pretest requirement from a module, preserving the exam and its history.", inputSchema: { type: "object", properties: { learnerId: { type: "string", enum: ["mark", "sister"] }, moduleId: { type: "string" }, examId: { type: "string" } }, required: ["learnerId", "moduleId", "examId"] } },
  ...structuredToolDefinitions({ ...questionSchema, required: ["id", "kind", "topic", "prompt"] }),
] as const;

async function requireModule(moduleId: string, learnerId: string) {
  const [row] = await getDb().select().from(studyModules).where(and(eq(studyModules.id, moduleId), eq(studyModules.learnerId, learnerId))).limit(1);
  if (!row) throw new Error("ไม่พบโมดูลของผู้เรียน");
  return row;
}

export async function runStudyTool(name: string, raw: unknown) {
  const db = getDb();
  if (name === "list_modules") {
    const args = z.object({ learnerId: learner }).parse(raw);
    return { modules: await listStudyModules(args.learnerId) };
  }
  if (name === "get_module") {
    const args = z.object({ learnerId: learner, moduleId: id }).parse(raw);
    const module = await getStudyModule(args.moduleId, args.learnerId);
    if (!module) throw new Error("ไม่พบโมดูลของผู้เรียน");
    return { module };
  }
  if (name === "get_results") {
    const args = z.object({ learnerId: learner, examId: id, offset: z.number().int().min(0).default(0) }).parse(raw);
    const [exam] = await db.select().from(customExams).where(and(eq(customExams.id, args.examId), eq(customExams.learnerId, args.learnerId))).limit(1);
    if (!exam) throw new Error("ไม่พบแบบทดสอบของผู้เรียน");
    const attempts = await db.select().from(customExamAttempts).where(and(eq(customExamAttempts.examId, args.examId), eq(customExamAttempts.learnerId, args.learnerId), eq(customExamAttempts.status, "completed"))).orderBy(desc(customExamAttempts.createdAt), desc(customExamAttempts.id)).limit(31).offset(args.offset);
    return { exam: { id: exam.id, title: exam.title }, attempts: attempts.slice(0, 30).map((item) => ({ id: item.id, completedAt: item.completedAt, result: parseResult(item.resultJson) })), nextOffset: attempts.length > 30 ? args.offset + 30 : null };
  }
  if (name === "get_exam") {
    const args = z.object({ learnerId: learner, examId: id }).parse(raw);
    const [exam] = await db.select().from(customExams).where(and(eq(customExams.id, args.examId), eq(customExams.learnerId, args.learnerId))).limit(1);
    if (!exam) throw new Error("ไม่พบแบบทดสอบของผู้เรียน");
    const [assignment] = await db.select().from(studyExamLinks).where(eq(studyExamLinks.examId, exam.id)).limit(1);
    const [structuredAssignment] = assignment ? [] : await db.select().from(learningExamLinks).where(eq(learningExamLinks.examId, exam.id)).limit(1);
    return { exam: { ...exam, questions: JSON.parse(exam.questionsJson) }, assignment: assignment ?? structuredAssignment ?? null };
  }
  if (name === "save_module") {
    const args = moduleInput.parse(raw);
    const moduleId = args.id;
    const [existing] = await db.select().from(studyModules).where(eq(studyModules.id, moduleId)).limit(1);
    if (existing && existing.learnerId !== args.learnerId) throw new Error("ไม่พบโมดูลของผู้เรียน");
    const now = new Date().toISOString();
    const values = { title: args.title, goal: args.goal ?? existing?.goal ?? "", targetDate: args.targetDate === undefined ? existing?.targetDate ?? null : args.targetDate, updatedAt: now };
    const changes = { title: args.title, ...(args.goal === undefined ? {} : { goal: args.goal }), ...(args.targetDate === undefined ? {} : { targetDate: args.targetDate }), updatedAt: now };
    const [saved] = await db.insert(studyModules).values({ id: moduleId, learnerId: args.learnerId, ...values, planType: "structured", createdAt: now })
      .onConflictDoUpdate({ target: studyModules.id, set: changes, setWhere: eq(studyModules.learnerId, args.learnerId) })
      .returning({ id: studyModules.id });
    if (!saved) throw new Error("ไม่พบโมดูลของผู้เรียน");
    return { id: moduleId };
  }
  if (name === "save_day") {
    const args = dayInput.parse(raw);
    const module = await requireModule(args.moduleId, args.learnerId);
    const dayId = args.id ?? crypto.randomUUID();
    const [existing] = await db.select().from(studyDays).where(eq(studyDays.id, dayId)).limit(1);
    if (module.planType === "structured" || !existing) throw new Error("เพิ่มบทใหม่ด้วย save_chapter และ save_sublesson ตามมาตรฐาน แผนเดิมยังเปิดเรียนได้");
    if (existing && existing.moduleId !== args.moduleId) throw new Error("ไม่พบวันเรียนในโมดูล");
    const now = new Date().toISOString();
    const values = { moduleId: args.moduleId, position: args.position, title: args.title, description: args.description ?? existing?.description ?? "", scheduledOn: args.scheduledOn === undefined ? existing?.scheduledOn ?? null : args.scheduledOn, linksJson: args.resources === undefined ? existing?.linksJson ?? "[]" : JSON.stringify(args.resources), updatedAt: now };
    const changes = { position: args.position, title: args.title, ...(args.description === undefined ? {} : { description: args.description }), ...(args.scheduledOn === undefined ? {} : { scheduledOn: args.scheduledOn }), ...(args.resources === undefined ? {} : { linksJson: JSON.stringify(args.resources) }), updatedAt: now };
    const [saved] = await db.insert(studyDays).values({ id: dayId, ...values, createdAt: now })
      .onConflictDoUpdate({ target: studyDays.id, set: changes, setWhere: eq(studyDays.moduleId, args.moduleId) })
      .returning({ id: studyDays.id });
    if (!saved) throw new Error("ไม่พบวันเรียนในโมดูล");
    return { id: dayId };
  }
  if (name === "save_exam") {
    const args = examInput.parse(raw);
    const module = await requireModule(args.moduleId, args.learnerId);
    if (module.planType === "structured" && args.dayId) throw new Error("ใช้ save_chapter_exam สำหรับข้อสอบบทย่อยและท้ายบท");
    const examId = args.id ?? crypto.randomUUID();
    const [oldLink] = await db.select().from(studyExamLinks).where(eq(studyExamLinks.examId, examId)).limit(1);
    if (!args.dayId && !oldLink && await hasStructuredProgress(args.moduleId, args.learnerId)) throw new Error("โมดูลนี้เริ่มเรียนแล้ว จึงเพิ่มข้อบังคับก่อนเรียนย้อนหลังไม่ได้");
    const passPercent = args.passPercent === undefined ? oldLink?.passPercent ?? null : args.passPercent;
    if (args.dayId) {
      const [day] = await db.select().from(studyDays).where(and(eq(studyDays.id, args.dayId), eq(studyDays.moduleId, args.moduleId))).limit(1);
      if (!day) throw new Error("ไม่พบวันเรียนในโมดูล");
    } else if (args.exam.minutes !== 0 || passPercent !== null) {
      throw new Error("แบบประเมินก่อนเรียนต้องไม่จับเวลาและไม่มีคะแนนผ่าน");
    }
    const [oldExam] = await db.select().from(customExams).where(eq(customExams.id, examId)).limit(1);
    if (oldExam && (oldExam.learnerId !== args.learnerId || oldExam.courseId !== args.moduleId || !oldLink)) throw new Error("ไม่พบชุดข้อสอบในตำแหน่งนี้");
    if (oldLink && (oldLink.moduleId !== args.moduleId || oldLink.dayId !== args.dayId)) throw new Error("ไม่พบชุดข้อสอบในตำแหน่งนี้");
    const exam = sanitizeExam({ ...args.exam, description: args.exam.description ?? oldExam?.description ?? "", enforceQuestionTime: args.exam.enforceQuestionTime ?? oldExam?.enforceQuestionTime ?? false }, examId, args.learnerId, args.moduleId);
    const errors = publishErrors(exam);
    if (errors.length) throw new Error(errors.slice(0, 6).join(" · "));
    const now = new Date().toISOString();
    const values = { title: exam.title, description: exam.description, minutes: exam.minutes, enforceQuestionTime: exam.enforceQuestionTime, questionsJson: JSON.stringify(exam.questions), status: "published", updatedAt: now };
    const changes = { ...values, description: args.exam.description === undefined ? sql`${customExams.description}` : exam.description, enforceQuestionTime: args.exam.enforceQuestionTime === undefined ? sql`${customExams.enforceQuestionTime}` : exam.enforceQuestionTime };
    const assignment = db.select({
      examId: sql<string>`${examId}`.as("exam_id"),
      moduleId: sql<string>`${args.moduleId}`.as("module_id"),
      dayId: sql<string | null>`${args.dayId}`.as("day_id"),
      passPercent: sql<number | null>`${passPercent}`.as("pass_percent"),
    }).from(customExams).where(and(eq(customExams.id, examId), eq(customExams.learnerId, args.learnerId), eq(customExams.courseId, args.moduleId)));
    const [savedExam, savedLink] = await db.batch([
      db.insert(customExams).values({ id: examId, learnerId: args.learnerId, courseId: args.moduleId, ...values, createdAt: now })
        .onConflictDoUpdate({ target: customExams.id, set: changes, setWhere: and(
          eq(customExams.learnerId, args.learnerId),
          eq(customExams.courseId, args.moduleId),
          sql`NOT EXISTS (SELECT 1 FROM ${studyExamLinks} WHERE ${studyExamLinks.examId} = ${examId} AND (${studyExamLinks.moduleId} <> ${args.moduleId} OR ${studyExamLinks.dayId} IS NOT ${args.dayId}))`,
        ) })
        .returning({ id: customExams.id }),
      db.insert(studyExamLinks).select(assignment)
        .onConflictDoUpdate({ target: studyExamLinks.examId, set: { passPercent: args.passPercent === undefined ? sql`${studyExamLinks.passPercent}` : passPercent }, setWhere: and(eq(studyExamLinks.moduleId, args.moduleId), args.dayId ? eq(studyExamLinks.dayId, args.dayId) : isNull(studyExamLinks.dayId)) })
        .returning({ examId: studyExamLinks.examId }),
    ]);
    if (!savedExam.length || !savedLink.length) throw new Error("ไม่พบชุดข้อสอบในตำแหน่งนี้");
    return { id: examId };
  }
  if (name === "remove_exam_from_plan") {
    const args = z.object({ learnerId: learner, moduleId: id, examId: id }).parse(raw);
    await requireModule(args.moduleId, args.learnerId);
    const [exam] = await db.select({ id: customExams.id }).from(customExams).where(and(eq(customExams.id, args.examId), eq(customExams.learnerId, args.learnerId), eq(customExams.courseId, args.moduleId))).limit(1);
    if (!exam) throw new Error("ไม่พบแบบทดสอบในโมดูล");
    const removed = await db.delete(studyExamLinks).where(and(eq(studyExamLinks.examId, args.examId), eq(studyExamLinks.moduleId, args.moduleId))).returning({ id: studyExamLinks.examId });
    if (!removed.length) throw new Error("ไม่พบข้อสอบเดิมที่ผูกแผนไว้");
    return { saved: true };
  }
  if (["get_learning_rules", "save_chapter", "save_sublesson", "save_chapter_exam", "upload_exam_audio"].includes(name)) return runStructuredTool(name, raw);
  throw new Error("Unknown tool");
}
