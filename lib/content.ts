import type { Question } from "@/lib/assessment";

export type Lesson = { day: number; title: string; subtitle: string; duration: number; quizMinutes: number; sourceUrl: string; contentUrl?: string; audioUrl?: string; intro: string; notes: string[]; questions: Question[] };

export const lessons: Record<string, Lesson[]> = {};

export function lessonsFor(courseId: string): Lesson[] {
  return lessons[courseId] ?? [];
}

export function lessonFor(courseId: string, day: number) {
  return lessonsFor(courseId).find((lesson) => lesson.day === day);
}
