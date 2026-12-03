CREATE TABLE `module_plans` (
	`id` text PRIMARY KEY NOT NULL,
	`learner_id` text NOT NULL,
	`course_id` text NOT NULL,
	`started_on` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `attempts` ADD `completed_at` text;