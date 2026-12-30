CREATE TABLE `dose_logs` (
	`medicine_id` integer NOT NULL,
	`day` text NOT NULL,
	`minute_of_day` integer NOT NULL,
	`dose` text NOT NULL,
	`taken_at` integer NOT NULL,
	PRIMARY KEY(`medicine_id`, `day`, `minute_of_day`),
	FOREIGN KEY (`medicine_id`) REFERENCES `medicines`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `dose_logs_day_idx` ON `dose_logs` (`day`);--> statement-breakpoint
CREATE TABLE `health_issues` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`started_on` text,
	`ended_on` text,
	`note` text DEFAULT '' NOT NULL,
	`avoid_action` text DEFAULT 'hide' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT "health_issues_name_ck" CHECK(length(trim("health_issues"."name")) > 0),
	CONSTRAINT "health_issues_days_ck" CHECK("health_issues"."ended_on" is null or "health_issues"."started_on" is null or "health_issues"."ended_on" >= "health_issues"."started_on")
);
--> statement-breakpoint
CREATE TABLE `issue_avoids` (
	`issue_id` integer NOT NULL,
	`food` text NOT NULL,
	PRIMARY KEY(`issue_id`, `food`),
	FOREIGN KEY (`issue_id`) REFERENCES `health_issues`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `medicine_times` (
	`medicine_id` integer NOT NULL,
	`minute_of_day` integer NOT NULL,
	PRIMARY KEY(`medicine_id`, `minute_of_day`),
	FOREIGN KEY (`medicine_id`) REFERENCES `medicines`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "medicine_times_minute_ck" CHECK("medicine_times"."minute_of_day" between 0 and 1439)
);
--> statement-breakpoint
CREATE TABLE `medicines` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`dose` text NOT NULL,
	`issue_id` integer,
	`food` text DEFAULT 'any' NOT NULL,
	`starts_on` text NOT NULL,
	`ends_on` text,
	`days_mask` integer DEFAULT 127 NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`issue_id`) REFERENCES `health_issues`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "medicines_name_ck" CHECK(length(trim("medicines"."name")) > 0),
	CONSTRAINT "medicines_days_ck" CHECK("medicines"."days_mask" between 1 and 127)
);
--> statement-breakpoint
CREATE INDEX `medicines_issue_idx` ON `medicines` (`issue_id`);--> statement-breakpoint
ALTER TABLE `dishes` ADD `is_deep_fried` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `pairings` ADD `is_deep_fried` integer DEFAULT false NOT NULL;