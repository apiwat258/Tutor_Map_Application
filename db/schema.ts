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
  updatedAt: text("updated_at").notNull(),
});
