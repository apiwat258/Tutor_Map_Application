export type StructuredExam = {
  id: string;
  title: string;
  ready: boolean;
  passed: boolean;
  passPercent: number | null;
  minutes: number;
  questionCount: number;
  attempts: { id: string; status: string; percent: number | null; createdAt: string }[];
};

export type StructuredLessonInput = {
  id: string;
  position: number;
  title: string;
  goal: string;
  scheduledOn: string | null;
  resources: { title: string; url: string }[];
  practice: string;
  contentDone: boolean;
  practiceDone: boolean;
  quiz: StructuredExam | null;
};

export type StructuredChapterInput = {
  id: string;
  position: number;
  title: string;
  description: string;
  goal: string;
  lessons: StructuredLessonInput[];
  finalExam: StructuredExam | null;
};

/** The same calculated gates are used for display and server-side access. */
export function buildStructuredRoadmap(chapters: StructuredChapterInput[], pretestPassed: boolean) {
  let priorChapterComplete = pretestPassed;
  return chapters.map((chapter) => {
    const unlocked = priorChapterComplete;
    let priorLessonComplete = unlocked;
    const lessons = chapter.lessons.map((lesson) => {
      const lessonUnlocked = priorLessonComplete;
      const configured = lesson.resources.length > 0 && Boolean(lesson.practice.trim()) && Boolean(lesson.quiz?.ready);
      const quizUnlocked = lessonUnlocked && lesson.contentDone && lesson.practiceDone && configured;
      const complete = Boolean(configured && lesson.contentDone && lesson.practiceDone && lesson.quiz?.passed);
      priorLessonComplete = priorLessonComplete && complete;
      return { ...lesson, configured, unlocked: lessonUnlocked, quizUnlocked, complete };
    });
    const finalReady = Boolean(chapter.finalExam?.ready && chapter.finalExam.minutes > 0 && chapter.finalExam.passPercent !== null && chapter.finalExam.passPercent >= 1 && chapter.finalExam.passPercent <= 100);
    const finalUnlocked = unlocked && lessons.length > 0 && lessons.every((lesson) => lesson.complete) && finalReady;
    const complete = Boolean(finalUnlocked && chapter.finalExam?.passed);
    priorChapterComplete = priorChapterComplete && complete;
    return { ...chapter, lessons, finalReady, finalUnlocked, complete, unlocked };
  });
}
