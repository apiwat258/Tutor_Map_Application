import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { customExamAttempts, customExams, learningChapters, learningExamLinks, learningLessonProgress, learningLessons, studyDayReadings, studyDays, studyExamLinks, studyExamPasses, studyModules } from "@/db/schema";
import { parseResult, resultPercent, satisfiesExam, type StudyResult } from "@/lib/study-policy";
import { buildStructuredRoadmap } from "@/lib/structured-policy";
export { parseResult, resultPercent, satisfiesExam } from "@/lib/study-policy";

export type StudyLink = { title: string; url: string };
type Attempt = typeof customExamAttempts.$inferSelect;

export async function saveExamPass(examId: string, learnerId: string, attemptId: string, result: StudyResult) {
  const db = getDb();
  const [legacy] = await db.select().from(studyExamLinks).where(eq(studyExamLinks.examId, examId)).limit(1);
  const [structured] = legacy ? [] : await db.select().from(learningExamLinks).where(eq(learningExamLinks.examId, examId)).limit(1);
  const link = legacy ?? structured;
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
  const examFor = (link: { examId: string; passPercent: number | null }) => {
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
  const [chapters, structuredLinks, progress] = await Promise.all([
    db.select().from(learningChapters).where(eq(learningChapters.moduleId, moduleId)).orderBy(asc(learningChapters.position)),
    db.select().from(learningExamLinks).where(eq(learningExamLinks.moduleId, moduleId)),
    db.select().from(learningLessonProgress).where(eq(learningLessonProgress.learnerId, learnerId)),
  ]);
  const lessons = chapters.length
    ? await db.select().from(learningLessons).where(inArray(learningLessons.chapterId, chapters.map((chapter) => chapter.id))).orderBy(asc(learningLessons.position))
    : [];
  const structured = buildStructuredRoadmap(chapters.map((chapter) => {
    const finalLink = structuredLinks.find((item) => item.chapterId === chapter.id && item.kind === "chapter");
    return {
      id: chapter.id, position: chapter.position, title: chapter.title, description: chapter.description, goal: chapter.goal,
      finalExam: finalLink ? examFor(finalLink) : null,
      lessons: lessons.filter((lesson) => lesson.chapterId === chapter.id).map((lesson) => {
        let resources: StudyLink[] = [];
        try { resources = JSON.parse(lesson.resourcesJson) as StudyLink[]; } catch { resources = []; }
        const saved = progress.find((item) => item.lessonId === lesson.id);
        const quizLink = structuredLinks.find((item) => item.lessonId === lesson.id && item.kind === "lesson");
        return { id: lesson.id, position: lesson.position, title: lesson.title, goal: lesson.goal, scheduledOn: lesson.scheduledOn,
          resources, practice: lesson.practice, contentDone: saved?.contentDone ?? false, practiceDone: saved?.practiceDone ?? false,
          quiz: quizLink ? examFor(quizLink) : null };
      }),
    };
  }), module.planType === "structured" ? !pretest || pretest.passed : priorComplete);
  return { ...module, pretest, days: roadmap, chapters: structured };
}

export async function examAccess(examId: string, learnerId: string) {
  const db = getDb();
  const [link] = await db.select().from(studyExamLinks).where(eq(studyExamLinks.examId, examId)).limit(1);
  if (!link) {
    const [structured] = await db.select().from(learningExamLinks).where(eq(learningExamLinks.examId, examId)).limit(1);
    if (!structured) return { allowed: true, pretest: false };
    const module = await getStudyModule(structured.moduleId, learnerId);
    const chapter = module?.chapters.find((item) => item.id === structured.chapterId);
    if (!chapter) return { allowed: false, pretest: false };
    if (structured.kind === "chapter") return { allowed: chapter.finalUnlocked, pretest: false };
    const lesson = chapter.lessons.find((item) => item.id === structured.lessonId);
    return { allowed: Boolean(lesson?.quizUnlocked), pretest: false };
  }
  const module = await getStudyModule(link.moduleId, learnerId);
  if (!module) return { allowed: false, pretest: false };
  if (!link.dayId) return { allowed: true, pretest: true };
  const day = module.days.find((item) => item.id === link.dayId);
  return { allowed: Boolean(day?.unlocked), pretest: false };
}
