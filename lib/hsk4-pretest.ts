import { env } from "cloudflare:workers";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { customExamAttempts, customExams } from "@/db/schema";
import { hsk4PretestSize } from "@/lib/hsk4-study";

export type Hsk4PretestGate = { examId: string | null; questionCount: number };

export function isHsk4Pretest(examId: string) {
  return Boolean(examId && examId === env.HSK4_PRETEST_EXAM_ID);
}

export async function requiredHsk4Pretest(learnerId: string, courseId: string): Promise<Hsk4PretestGate | null> {
  if (learnerId !== "sister" || courseId !== "hsk4") return null;
  const examId = env.HSK4_PRETEST_EXAM_ID;
  const locked = { examId: null, questionCount: hsk4PretestSize };
  if (!examId) return locked;

  const db = getDb();
  const [completed] = await db.select({ id: customExamAttempts.id }).from(customExamAttempts)
    .where(and(
      eq(customExamAttempts.learnerId, learnerId),
      eq(customExamAttempts.examId, examId),
      eq(customExamAttempts.status, "completed"),
      sql`json_extract(${customExamAttempts.resultJson}, '$.answered') = ${hsk4PretestSize}`,
      sql`json_extract(${customExamAttempts.resultJson}, '$.total') = ${hsk4PretestSize}`,
    )).limit(1);
  if (completed) return null;

  const [published] = await db.select({ id: customExams.id }).from(customExams)
    .where(and(
      eq(customExams.id, examId),
      eq(customExams.learnerId, learnerId),
      eq(customExams.courseId, courseId),
      eq(customExams.status, "published"),
      eq(customExams.minutes, 0),
      sql`json_array_length(${customExams.questionsJson}) = ${hsk4PretestSize}`,
    )).limit(1);
  return published ? { examId, questionCount: hsk4PretestSize } : locked;
}
