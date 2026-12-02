CREATE TABLE `attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`learner_id` text NOT NULL,
	`course_id` text NOT NULL,
	`day` integer NOT NULL,
	`answers_json` text DEFAULT '{}' NOT NULL,
	`elapsed_seconds` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'in_progress' NOT NULL,
	`result_json` text,
	`next_plan_json` text,
	`updated_at` text NOT NULL
);
