import { sqliteTable, text, integer, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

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
  revision: integer("revision").notNull().default(0),
});

export const studyModules = sqliteTable("study_modules", {
  id: text("id").primaryKey(),
  learnerId: text("learner_id").notNull(),
  title: text("title").notNull(),
  goal: text("goal").notNull().default(""),
  targetDate: text("target_date"),
  planType: text("plan_type").notNull().default("legacy"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const studyDays = sqliteTable("study_days", {
  id: text("id").primaryKey(),
  moduleId: text("module_id").notNull(),
  position: integer("position").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  scheduledOn: text("scheduled_on"),
  linksJson: text("links_json").notNull().default("[]"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (table) => [uniqueIndex("study_days_position").on(table.moduleId, table.position)]);

export const studyExamLinks = sqliteTable("study_exam_links", {
  examId: text("exam_id").primaryKey(),
  moduleId: text("module_id").notNull(),
  dayId: text("day_id"),
  passPercent: integer("pass_percent"),
}, (table) => [uniqueIndex("study_one_pretest").on(table.moduleId).where(sql`${table.dayId} IS NULL`)]);

export const studyDayReadings = sqliteTable("study_day_readings", {
  dayId: text("day_id").primaryKey(),
  learnerId: text("learner_id").notNull(),
  completedAt: text("completed_at").notNull(),
});

export const studyExamPasses = sqliteTable("study_exam_passes", {
  examId: text("exam_id").primaryKey(),
  learnerId: text("learner_id").notNull(),
  attemptId: text("attempt_id").notNull(),
  passedAt: text("passed_at").notNull(),
});

export const learningChapters = sqliteTable("learning_chapters", {
  id: text("id").primaryKey(),
  moduleId: text("module_id").notNull(),
  position: integer("position").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  goal: text("goal").notNull().default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (table) => [uniqueIndex("learning_chapter_position").on(table.moduleId, table.position)]);

export const learningLessons = sqliteTable("learning_lessons", {
  id: text("id").primaryKey(),
  chapterId: text("chapter_id").notNull(),
  position: integer("position").notNull(),
  title: text("title").notNull(),
  goal: text("goal").notNull().default(""),
  resourcesJson: text("resources_json").notNull().default("[]"),
  practice: text("practice").notNull().default(""),
  scheduledOn: text("scheduled_on"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (table) => [uniqueIndex("learning_lesson_position").on(table.chapterId, table.position)]);

export const learningLessonProgress = sqliteTable("learning_lesson_progress", {
  lessonId: text("lesson_id").primaryKey(),
  learnerId: text("learner_id").notNull(),
  contentDone: integer("content_done", { mode: "boolean" }).notNull().default(false),
  practiceDone: integer("practice_done", { mode: "boolean" }).notNull().default(false),
  updatedAt: text("updated_at").notNull(),
});

export const learningExamLinks = sqliteTable("learning_exam_links", {
  examId: text("exam_id").primaryKey(),
  moduleId: text("module_id").notNull(),
  chapterId: text("chapter_id").notNull(),
  lessonId: text("lesson_id"),
  kind: text("kind").notNull(),
  passPercent: integer("pass_percent"),
}, (table) => [
  uniqueIndex("learning_lesson_quiz").on(table.lessonId).where(sql`${table.kind} = 'lesson'`),
  uniqueIndex("learning_chapter_final").on(table.chapterId).where(sql`${table.kind} = 'chapter'`),
]);
