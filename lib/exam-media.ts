import type { Question } from "./assessment.ts";
import type { CustomExam } from "./custom-exams.ts";

/** Refresh recordings without replacing the assessment the learner started. */
export function addMatchingAudio(snapshot: CustomExam, currentQuestions: Question[]): CustomExam {
  const currentById = new Map(currentQuestions.map((question) => [question.id, question]));
  let changed = false;
  const questions = snapshot.questions.map((question) => {
    const current = currentById.get(question.id);
    // A stable ID alone is insufficient: a recording must read the same text.
    if (!question.audioText?.trim() || !current?.audioUrl || question.audioUrl === current.audioUrl
      || current.audioText !== question.audioText) return question;
    changed = true;
    return { ...question, audioUrl: current.audioUrl };
  });
  return changed ? { ...snapshot, questions } : snapshot;
}
