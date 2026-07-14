CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `weeks` (
	`id` text PRIMARY KEY NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`label` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `weeks_start_date_idx` ON `weeks` (`start_date`);--> statement-breakpoint
CREATE TABLE `topics` (
	`id` text PRIMARY KEY NOT NULL,
	`week_id` text NOT NULL,
	`scheduled_date` text NOT NULL,
	`day_label` text NOT NULL,
	`area` text NOT NULL,
	`title` text NOT NULL,
	`status` text DEFAULT 'Planificado' NOT NULL,
	`origin` text DEFAULT 'Planificado' NOT NULL,
	`source` text,
	`notes` text,
	`published_url` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`week_id`) REFERENCES `weeks`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `topics_week_idx` ON `topics` (`week_id`);--> statement-breakpoint
CREATE INDEX `topics_area_idx` ON `topics` (`area`);--> statement-breakpoint
CREATE UNIQUE INDEX `topics_week_date_title_idx` ON `topics` (`week_id`,`scheduled_date`,`title`);
