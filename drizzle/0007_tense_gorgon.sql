CREATE TABLE `learning_chapters` (
	`id` text PRIMARY KEY NOT NULL,
	`module_id` text NOT NULL,
	`position` integer NOT NULL,
	`title` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`goal` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `learning_chapter_position` ON `learning_chapters` (`module_id`,`position`);--> statement-breakpoint
CREATE TABLE `learning_exam_links` (
	`exam_id` text PRIMARY KEY NOT NULL,
	`module_id` text NOT NULL,
	`chapter_id` text NOT NULL,
	`lesson_id` text,
	`kind` text NOT NULL,
	`pass_percent` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `learning_lesson_quiz` ON `learning_exam_links` (`lesson_id`) WHERE "learning_exam_links"."kind" = 'lesson';--> statement-breakpoint
CREATE UNIQUE INDEX `learning_chapter_final` ON `learning_exam_links` (`chapter_id`) WHERE "learning_exam_links"."kind" = 'chapter';--> statement-breakpoint
CREATE TABLE `learning_lesson_progress` (
	`lesson_id` text PRIMARY KEY NOT NULL,
	`learner_id` text NOT NULL,
	`content_done` integer DEFAULT false NOT NULL,
	`practice_done` integer DEFAULT false NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `learning_lessons` (
	`id` text PRIMARY KEY NOT NULL,
	`chapter_id` text NOT NULL,
	`position` integer NOT NULL,
	`title` text NOT NULL,
	`goal` text DEFAULT '' NOT NULL,
	`resources_json` text DEFAULT '[]' NOT NULL,
	`practice` text DEFAULT '' NOT NULL,
	`scheduled_on` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `learning_lesson_position` ON `learning_lessons` (`chapter_id`,`position`);--> statement-breakpoint
ALTER TABLE `study_modules` ADD `plan_type` text DEFAULT 'legacy' NOT NULL;