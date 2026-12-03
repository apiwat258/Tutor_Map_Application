CREATE TABLE `custom_exam_attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`exam_id` text NOT NULL,
	`learner_id` text NOT NULL,
	`exam_json` text NOT NULL,
	`answers_json` text DEFAULT '{}' NOT NULL,
	`elapsed_seconds` integer DEFAULT 0 NOT NULL,
	`question_index` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'in_progress' NOT NULL,
	`result_json` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`completed_at` text
);
--> statement-breakpoint
CREATE TABLE `custom_exams` (
	`id` text PRIMARY KEY NOT NULL,
	`learner_id` text NOT NULL,
	`course_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`minutes` integer DEFAULT 15 NOT NULL,
	`enforce_question_time` integer DEFAULT false NOT NULL,
	`questions_json` text DEFAULT '[]' NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
