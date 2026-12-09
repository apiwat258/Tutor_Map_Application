import type { Question } from "./assessment.ts";
import type { CustomExam } from "./custom-exams.ts";

/** Add a missing recording without replacing the assessment the learner started. */
export function addMatchingAudio(snapshot: CustomExam, currentQuestions: Question[]): CustomExam {
  const currentById = new Map(currentQuestions.map((question) => [question.id, question]));
  let changed = false;
  const questions = snapshot.questions.map((question) => {
    const current = currentById.get(question.id);
    // A stable ID alone is insufficient: a recording must read the same text.
    if (question.audioUrl || !question.audioText?.trim() || !current?.audioUrl
      || current.audioText !== question.audioText) return question;
    changed = true;
    return { ...question, audioUrl: current.audioUrl };
  });
  return changed ? { ...snapshot, questions } : snapshot;
}
