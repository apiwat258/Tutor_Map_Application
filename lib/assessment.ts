export type QuestionKind = "single" | "multiple" | "reading" | "listening" | "written";

export type Question = {
  id: string;
  part?: string;
  kind?: QuestionKind;
  topic: string;
  prompt: string;
  passage?: string;
  options?: string[];
  answer?: number;
  answers?: number[];
  explanation: string;
  rubric?: string[];
  audioText?: string;
  audioUrl?: string;
  imageUrl?: string;
  targetSeconds?: number;
};

export type Answer = {
  selected: number | null;
  selectedMany: number[];
  text: string;
  guessed: boolean;
  note: string;
  timeSeconds: number;
};

export function emptyAnswer(): Answer {
  return { selected: null, selectedMany: [], text: "", guessed: false, note: "", timeSeconds: 0 };
}

export function normalizeAnswer(question: Pick<Question, "options">, raw: unknown): Answer {
  const input = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const options = question.options ?? [];
  const selected = typeof input.selected === "number" && Number.isInteger(input.selected) && input.selected >= 0 && input.selected < options.length ? input.selected : null;
  const selectedMany = Array.isArray(input.selectedMany) ? [...new Set(input.selectedMany.filter((value): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value < options.length))] : [];
  return {
    selected,
    selectedMany,
    text: typeof input.text === "string" ? input.text.slice(0, 4000) : "",
    guessed: input.guessed === true,
    note: typeof input.note === "string" ? input.note.slice(0, 1500) : "",
    timeSeconds: Math.min(86400, Math.max(0, Math.floor(Number(input.timeSeconds) || 0))),
  };
}

export function isAnswered(question: Pick<Question, "kind">, answer: Answer | undefined) {
  if (!answer) return false;
  if (question.kind === "written") return answer.text.trim().length > 0;
  if (question.kind === "multiple") return answer.selectedMany.length > 0;
  return answer.selected !== null;
}

export function grade(question: Question, answer: Answer | undefined): boolean | null {
  if (question.kind === "written") return null;
  if (!isAnswered(question, answer)) return false;
  if (question.kind === "multiple") {
    const expected = [...(question.answers ?? [])].sort((a, b) => a - b);
    const actual = [...(answer?.selectedMany ?? [])].sort((a, b) => a - b);
    return expected.length === actual.length && expected.every((value, index) => value === actual[index]);
  }
  return answer?.selected === question.answer;
}
