CREATE TABLE `study_day_readings` (
	`day_id` text PRIMARY KEY NOT NULL,
	`learner_id` text NOT NULL,
	`completed_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `study_days` (
	`id` text PRIMARY KEY NOT NULL,
	`module_id` text NOT NULL,
	`position` integer NOT NULL,
	`title` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`scheduled_on` text,
	`links_json` text DEFAULT '[]' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `study_days_position` ON `study_days` (`module_id`,`position`);--> statement-breakpoint
CREATE TABLE `study_exam_links` (
	`exam_id` text PRIMARY KEY NOT NULL,
	`module_id` text NOT NULL,
	`day_id` text,
	`pass_percent` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `study_one_pretest` ON `study_exam_links` (`module_id`) WHERE "study_exam_links"."day_id" IS NULL;--> statement-breakpoint
CREATE TABLE `study_exam_passes` (
	`exam_id` text PRIMARY KEY NOT NULL,
	`learner_id` text NOT NULL,
	`attempt_id` text NOT NULL,
	`passed_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `study_modules` (
	`id` text PRIMARY KEY NOT NULL,
	`learner_id` text NOT NULL,
	`title` text NOT NULL,
	`goal` text DEFAULT '' NOT NULL,
	`target_date` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
