export type QuestionKind = "single" | "multiple" | "reading" | "listening" | "written" | "fill" | "order" | "match" | "hotspot" | "screen" | "checklist" | "paper";

export type CaseStudy = { title: string; sections: { title: string; text: string }[] };
export type ScreenField = { label: string; options: string[] };

export type Question = {
  id: string;
  part?: string;
  kind?: QuestionKind;
  topic: string;
  prompt: string;
  passage?: string;
  passages?: { title: string; text: string }[];
  caseStudy?: CaseStudy;
  screen?: { title: string; description?: string; fields: ScreenField[] };
  options?: string[];
  answer?: number;
  answers?: number[];
  answerText?: string[];
  items?: string[];
  regions?: { label: string; x: number; y: number; width: number; height: number }[];
  audioOnlyOptions?: boolean;
  groupId?: string;
  section?: string;
  sectionMinutes?: number;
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

export function normalizeAnswer(question: Pick<Question, "options" | "kind" | "items" | "regions" | "screen">, raw: unknown): Answer {
  const input = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const options = question.options ?? [];
  const selectionCount = question.kind === "hotspot" ? question.regions?.length ?? 0 : options.length;
  const selected = typeof input.selected === "number" && Number.isInteger(input.selected) && input.selected >= 0 && input.selected < selectionCount ? input.selected : null;
  const rawMany = Array.isArray(input.selectedMany) ? input.selectedMany : [];
  const selectedMany = question.kind === "match" || question.kind === "screen"
    ? Array.from({ length: question.kind === "screen" ? question.screen?.fields.length ?? 0 : question.items?.length ?? 0 }, (_, index) => { const value = rawMany[index]; const count = question.kind === "screen" ? question.screen?.fields[index]?.options.length ?? 0 : options.length; return typeof value === "number" && Number.isInteger(value) && value >= 0 && value < count ? value : -1; })
    : [...new Set(rawMany.filter((value): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value < options.length))];
  return {
    selected,
    selectedMany,
    text: typeof input.text === "string" ? input.text.slice(0, 4000) : "",
    guessed: input.guessed === true,
    note: typeof input.note === "string" ? input.note.slice(0, 1500) : "",
    timeSeconds: Math.min(86400, Math.max(0, Math.floor(Number(input.timeSeconds) || 0))),
  };
}

export function isAnswered(question: Pick<Question, "kind" | "options" | "items" | "screen">, answer: Answer | undefined) {
  if (!answer) return false;
  if (question.kind === "written" || question.kind === "fill") return answer.text.trim().length > 0;
  if (question.kind === "paper") return answer.text === "paper";
  if (question.kind === "multiple" || question.kind === "checklist") return answer.selectedMany.length > 0;
  if (question.kind === "order") return answer.selectedMany.length === (question.options?.length ?? 0) && answer.selectedMany.length > 0;
  if (question.kind === "match") return answer.selectedMany.length === (question.items?.length ?? 0) && answer.selectedMany.every((value) => value >= 0) && answer.selectedMany.length > 0;
  if (question.kind === "screen") return answer.selectedMany.length === (question.screen?.fields.length ?? 0) && answer.selectedMany.every((value) => value >= 0) && answer.selectedMany.length > 0;
  return answer.selected !== null;
}

export function grade(question: Question, answer: Answer | undefined): boolean | null {
  if (["written", "paper", "checklist"].includes(question.kind ?? "")) return null;
  if (!isAnswered(question, answer)) return false;
  if (question.kind === "fill") {
    const submitted = answer?.text.trim().replace(/\s+/g, " ").toLocaleLowerCase();
    return (question.answerText ?? []).some((value) => value.trim().replace(/\s+/g, " ").toLocaleLowerCase() === submitted);
  }
  if (question.kind === "order" || question.kind === "match" || question.kind === "screen") {
    const expected = question.answers ?? [];
    const actual = answer?.selectedMany ?? [];
    return expected.length === actual.length && expected.every((value, index) => value === actual[index]);
  }
  if (question.kind === "multiple") {
    const expected = [...(question.answers ?? [])].sort((a, b) => a - b);
    const actual = [...(answer?.selectedMany ?? [])].sort((a, b) => a - b);
    return expected.length === actual.length && expected.every((value, index) => value === actual[index]);
  }
  return answer?.selected === question.answer;
}
