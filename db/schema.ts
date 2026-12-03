import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const attempts = sqliteTable("attempts", {
  id: text("id").primaryKey(),
  learnerId: text("learner_id").notNull(),
  courseId: text("course_id").notNull(),
  day: integer("day").notNull(),
  answersJson: text("answers_json").notNull().default("{}"),
  elapsedSeconds: integer("elapsed_seconds").notNull().default(0),
  quizStarted: integer("quiz_started", { mode: "boolean" }).notNull().default(false),
  maxReached: integer("max_reached").notNull().default(0),
  status: text("status").notNull().default("in_progress"),
  resultJson: text("result_json"),
  nextPlanJson: text("next_plan_json"),
  completedAt: text("completed_at"),
  updatedAt: text("updated_at").notNull(),
});

export const modulePlans = sqliteTable("module_plans", {
  id: text("id").primaryKey(),
  learnerId: text("learner_id").notNull(),
  courseId: text("course_id").notNull(),
  startedOn: text("started_on").notNull(),
});

export const flashcards = sqliteTable("flashcards", {
  id: text("id").primaryKey(),
  learnerId: text("learner_id").notNull(),
  deckId: text("deck_id").notNull(),
  front: text("front").notNull(),
  back: text("back").notNull(),
  source: text("source").notNull().default("manual"),
  dueAt: text("due_at").notNull(),
  intervalDays: integer("interval_days").notNull().default(0),
  ease: integer("ease").notNull().default(250),
  repetitions: integer("repetitions").notNull().default(0),
  lapses: integer("lapses").notNull().default(0),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const customExams = sqliteTable("custom_exams", {
  id: text("id").primaryKey(),
  learnerId: text("learner_id").notNull(),
  courseId: text("course_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  minutes: integer("minutes").notNull().default(15),
  enforceQuestionTime: integer("enforce_question_time", { mode: "boolean" }).notNull().default(false),
  questionsJson: text("questions_json").notNull().default("[]"),
  status: text("status").notNull().default("draft"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const customExamAttempts = sqliteTable("custom_exam_attempts", {
  id: text("id").primaryKey(),
  examId: text("exam_id").notNull(),
  learnerId: text("learner_id").notNull(),
  examJson: text("exam_json").notNull(),
  answersJson: text("answers_json").notNull().default("{}"),
  elapsedSeconds: integer("elapsed_seconds").notNull().default(0),
  questionIndex: integer("question_index").notNull().default(0),
  status: text("status").notNull().default("in_progress"),
  resultJson: text("result_json"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  completedAt: text("completed_at"),
});
