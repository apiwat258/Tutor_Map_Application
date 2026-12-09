import { isAnswered, type Answer, type Question } from "./assessment.ts";

export type StudyResult = { total?: number; answered?: number; pendingReview?: number; correct?: number; details?: { correct: boolean | null; skipped: boolean; guessed: boolean; topic: string }[] };

export function parseResult(value: string | null): StudyResult | null {
  try { return value ? JSON.parse(value) as StudyResult : null; } catch { return null; }
}

export function resultPercent(result: StudyResult | null): number | null {
  if (!result || !result.total || result.pendingReview) return null;
  const correct = result.details ? result.details.filter((detail) => detail.correct === true).length : result.correct ?? 0;
  return Math.round(correct * 1000 / result.total) / 10;
}

export function satisfiesExam(result: StudyResult | null, threshold: number | null): boolean {
  if (!result) return false;
  if (threshold === null) return true;
  if (!result.total || result.pendingReview) return false;
  const correct = result.details ? result.details.filter((detail) => detail.correct === true).length : result.correct ?? 0;
  return correct * 100 >= threshold * result.total;
}

export function pretestComplete(questions: Question[], answers: Record<string, Answer>): boolean {
  return questions.every((question) => isAnswered(question, answers[question.id]) || answers[question.id]?.guessed === true);
}
