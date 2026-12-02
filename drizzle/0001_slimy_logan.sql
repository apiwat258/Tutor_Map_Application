ALTER TABLE `attempts` ADD `quiz_started` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `attempts` ADD `max_reached` integer DEFAULT 0 NOT NULL;