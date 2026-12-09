import { and, asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { customExamAttempts, customExams, studyDayReadings, studyDays, studyExamLinks, studyExamPasses, studyModules } from "@/db/schema";
import { parseResult, resultPercent, satisfiesExam, type StudyResult } from "@/lib/study-policy";
export { parseResult, resultPercent, satisfiesExam } from "@/lib/study-policy";

export type StudyLink = { title: string; url: string };
type Attempt = typeof customExamAttempts.$inferSelect;

export async function saveExamPass(examId: string, learnerId: string, attemptId: string, result: StudyResult) {
  const db = getDb();
  const [link] = await db.select().from(studyExamLinks).where(eq(studyExamLinks.examId, examId)).limit(1);
  if (!link || !satisfiesExam(result, link.passPercent)) return;
  await db.insert(studyExamPasses).values({ examId, learnerId, attemptId, passedAt: new Date().toISOString() }).onConflictDoNothing();
}

export async function listStudyModules(learnerId: string) {
  return getDb().select().from(studyModules).where(eq(studyModules.learnerId, learnerId)).orderBy(desc(studyModules.updatedAt));
}

export async function getStudyModule(moduleId: string, learnerId: string) {
  const db = getDb();
  const [module] = await db.select().from(studyModules).where(and(eq(studyModules.id, moduleId), eq(studyModules.learnerId, learnerId))).limit(1);
  if (!module) return null;
  const [days, links, readings, exams, attempts, passes] = await Promise.all([
    db.select().from(studyDays).where(eq(studyDays.moduleId, moduleId)).orderBy(asc(studyDays.position)),
    db.select().from(studyExamLinks).where(eq(studyExamLinks.moduleId, moduleId)),
    db.select().from(studyDayReadings).where(eq(studyDayReadings.learnerId, learnerId)),
    db.select().from(customExams).where(and(eq(customExams.courseId, moduleId), eq(customExams.learnerId, learnerId))),
    db.select().from(customExamAttempts).where(eq(customExamAttempts.learnerId, learnerId)).orderBy(desc(customExamAttempts.createdAt)),
    db.select().from(studyExamPasses).where(eq(studyExamPasses.learnerId, learnerId)),
  ]);
  const examFor = (link: typeof studyExamLinks.$inferSelect) => {
    const exam = exams.find((item) => item.id === link.examId);
    if (!exam || exam.status !== "published") return { id: link.examId, title: exam?.title ?? "แบบทดสอบ", ready: false, passed: false, passPercent: link.passPercent, minutes: exam?.minutes ?? 0, questionCount: 0, attempts: [] as { id: string; status: string; percent: number | null; createdAt: string }[] };
    const history = attempts.filter((item) => item.examId === exam.id);
    const passed = passes.some((item) => item.examId === exam.id) || history.some((item) => item.status === "completed" && satisfiesExam(parseResult(item.resultJson), link.passPercent));
    let questionCount = 0;
    try { questionCount = (JSON.parse(exam.questionsJson) as unknown[]).length; } catch { questionCount = 0; }
    return { id: exam.id, title: exam.title, ready: true, passed, passPercent: link.passPercent, minutes: exam.minutes, questionCount, attempts: history.map((item: Attempt) => ({ id: item.id, status: item.status, percent: resultPercent(parseResult(item.resultJson)), createdAt: item.createdAt })) };
  };
  const pretestLink = links.find((link) => !link.dayId);
  const pretest = pretestLink ? examFor(pretestLink) : null;
  let priorComplete = !pretest || pretest.passed;
  const roadmap = days.map((day) => {
    let resources: StudyLink[] = [];
    try { resources = JSON.parse(day.linksJson) as StudyLink[]; } catch { resources = []; }
    const dayExams = links.filter((link) => link.dayId === day.id).map(examFor);
    const readingDone = resources.length === 0 || readings.some((reading) => reading.dayId === day.id);
    const configured = resources.length > 0 || dayExams.length > 0;
    const complete = configured && readingDone && dayExams.every((exam) => exam.passed);
    const unlocked = priorComplete;
    priorComplete = priorComplete && complete;
    return { id: day.id, position: day.position, title: day.title, description: day.description, scheduledOn: day.scheduledOn, resources, readingDone, exams: dayExams, complete, unlocked, configured };
  });
  return { ...module, pretest, days: roadmap };
}

export async function examAccess(examId: string, learnerId: string) {
  const db = getDb();
  const [link] = await db.select().from(studyExamLinks).where(eq(studyExamLinks.examId, examId)).limit(1);
  if (!link) return { allowed: true, pretest: false };
  const module = await getStudyModule(link.moduleId, learnerId);
  if (!module) return { allowed: false, pretest: false };
  if (!link.dayId) return { allowed: true, pretest: true };
  const day = module.days.find((item) => item.id === link.dayId);
  return { allowed: Boolean(day?.unlocked), pretest: false };
}
