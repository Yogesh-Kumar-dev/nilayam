CREATE TABLE `chore_logs` (
	`chore_id` integer NOT NULL,
	`day` text NOT NULL,
	`started_at` integer,
	`check_at` integer,
	`outcome` text,
	`finished_at` integer,
	PRIMARY KEY(`chore_id`, `day`),
	FOREIGN KEY (`chore_id`) REFERENCES `chores`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `chores` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`starts_on` text NOT NULL,
	`minute_of_day` integer NOT NULL,
	`unit` text NOT NULL,
	`every` integer DEFAULT 1 NOT NULL,
	`minutes` integer NOT NULL,
	`ring` text DEFAULT 'alarm' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT "chores_name_ck" CHECK(length(trim("chores"."name")) > 0),
	CONSTRAINT "chores_minute_ck" CHECK("chores"."minute_of_day" between 0 and 1439),
	CONSTRAINT "chores_every_ck" CHECK("chores"."every" between 1 and 365),
	CONSTRAINT "chores_minutes_ck" CHECK("chores"."minutes" between 1 and 480)
);
--> statement-breakpoint
CREATE TABLE `snoozes` (
	`id` text PRIMARY KEY NOT NULL,
	`until` integer NOT NULL
);
