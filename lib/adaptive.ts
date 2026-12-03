import type { Lesson } from "./content";

export type PriorResult = {
  details: { id: string; correct: boolean | null; skipped: boolean; guessed: boolean; timeSeconds?: number }[];
};

// Reuse a small number of text questions that the learner missed or guessed.
// New questions stay in their original order so an in-progress quiz is stable.
export function withReviewQuestions(next: Lesson | null, prior: Lesson | null, previous: PriorResult | null, keepOriginal = false): Lesson | null {
  if (!next || !prior || !previous || keepOriginal) return next;
  const byId = new Map(prior.questions.map((question) => [question.id, question]));
  const candidates = previous.details
    .filter((detail) => detail.correct === false || detail.skipped || detail.guessed)
    .sort((a, b) => Number(b.correct === false) - Number(a.correct === false) || Number(b.guessed) - Number(a.guessed))
    .map((detail) => byId.get(detail.id))
    .filter((question): question is NonNullable<typeof question> => Boolean(question))
    .filter((question) => (question.kind === undefined || question.kind === "single" || question.kind === "multiple")
      && !question.passage && !question.imageUrl && !question.audioUrl && !question.audioText && !question.groupId && !question.audioOnlyOptions);
  const selected = candidates.filter((question, index) => candidates.findIndex((item) => item.topic === question.topic) === index).slice(0, 2);
  for (const question of candidates) {
    if (selected.length >= 2) break;
    if (!selected.some((item) => item.id === question.id)) selected.push(question);
  }
  const review = selected.map((question) => ({ ...question, id: `review:${question.id}`, part: "ทวนจากวันก่อน" }));
  if (!review.length) return next;
  return { ...next, quizMinutes: next.quizMinutes + review.length * 2, questions: [...next.questions, ...review] };
}
