import type { Question } from "./assessment.ts";
import type { CustomExam } from "./custom-exams.ts";

const legacyUncertaintyOption = "ยังไม่รู้ / ยังแยกไม่ออก";

// Compare persisted question data without depending on object key order.
function stableJson(value: unknown): string | undefined {
  return JSON.stringify(value, (_key, item) => item && typeof item === "object" && !Array.isArray(item)
    ? Object.fromEntries(Object.entries(item).sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0))
    : item);
}

function questionMetadata(question: Question) {
  return Object.fromEntries(Object.entries(question).filter(([key]) => key !== "options"));
}

// The caller must also restrict this compatibility update to active pretests.
export function reconcileUncertaintyChoices(
  snapshot: CustomExam,
  currentQuestions: Question[],
  currentDescription?: string,
): { exam: CustomExam; removedIndices: Record<string, number> } {
  const unchanged = () => ({ exam: snapshot, removedIndices: {} });
  if (snapshot.minutes !== 0) return unchanged();
  const currentById = new Map(currentQuestions.map((question) => [question.id, question]));
  if (currentById.size !== currentQuestions.length || new Set(snapshot.questions.map((question) => question.id)).size !== snapshot.questions.length) return unchanged();

  const removed: [string, number][] = [];
  const questions = snapshot.questions.map((question) => {
    const current = currentById.get(question.id);
    if (question.kind !== "single" || current?.kind !== "single") return question;
    const previousOptions = question.options;
    const currentOptions = current.options;
    if (!previousOptions || !currentOptions || currentOptions.length !== 4 || previousOptions.length !== currentOptions.length + 1) return question;
    const removedIndex = previousOptions.length - 1;
    if (previousOptions[removedIndex] !== legacyUncertaintyOption || !currentOptions.every((option, index) => option === previousOptions[index])) return question;
    if (typeof question.answer !== "number" || !Number.isInteger(question.answer) || question.answer < 0 || question.answer >= currentOptions.length) return question;
    if (stableJson(questionMetadata(question)) !== stableJson(questionMetadata(current))) return question;
    removed.push([question.id, removedIndex]);
    return { ...question, options: [...currentOptions] };
  });

  if (!removed.length) return unchanged();
  return {
    exam: { ...snapshot, description: currentDescription ?? snapshot.description, questions },
    removedIndices: Object.fromEntries(removed),
  };
}

export function remapUncertaintyAnswers(
  raw: Record<string, unknown>,
  removedIndices: Record<string, number>,
): Record<string, unknown> {
  let result = raw;
  for (const [id, index] of Object.entries(removedIndices)) {
    if (!Object.hasOwn(raw, id) || !Number.isInteger(index) || index < 0) continue;
    const value = raw[id];
    if (!value || typeof value !== "object" || Array.isArray(value)) continue;
    const answer = value as Record<string, unknown>;
    if (answer.selected !== index) continue;
    if (result === raw) result = { ...raw };
    result[id] = { ...answer, selected: null, guessed: true };
  }
  return result;
}
