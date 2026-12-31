CREATE TABLE `occasions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`day` text NOT NULL,
	`minute_of_day` integer,
	`notices` integer NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	CONSTRAINT "occasions_name_ck" CHECK(length(trim("occasions"."name")) > 0),
	CONSTRAINT "occasions_minute_ck" CHECK("occasions"."minute_of_day" between 0 and 1439),
	CONSTRAINT "occasions_notices_ck" CHECK("occasions"."notices" between 0 and 7)
);
--> statement-breakpoint
CREATE TABLE `reading_logs` (
	`reading_id` integer NOT NULL,
	`day` text NOT NULL,
	`count` integer DEFAULT 0 NOT NULL,
	`lit_at` integer,
	PRIMARY KEY(`reading_id`, `day`),
	FOREIGN KEY (`reading_id`) REFERENCES `readings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `reading_pages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`reading_id` integer NOT NULL,
	`position` integer NOT NULL,
	`thumb` text NOT NULL,
	`data` text NOT NULL,
	FOREIGN KEY (`reading_id`) REFERENCES `readings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `reading_pages_reading_idx` ON `reading_pages` (`reading_id`,`position`);--> statement-breakpoint
CREATE TABLE `readings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`way` text NOT NULL,
	`words` text DEFAULT '' NOT NULL,
	`other_words` text DEFAULT '' NOT NULL,
	`times` integer DEFAULT 1 NOT NULL,
	`part` text NOT NULL,
	`days_mask` integer DEFAULT 127 NOT NULL,
	`remind` text DEFAULT 'no' NOT NULL,
	`minute_of_day` integer NOT NULL,
	`page` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT "readings_name_ck" CHECK(length(trim("readings"."name")) > 0),
	CONSTRAINT "readings_times_ck" CHECK("readings"."times" between 1 and 1008),
	CONSTRAINT "readings_days_ck" CHECK("readings"."days_mask" between 1 and 127),
	CONSTRAINT "readings_minute_ck" CHECK("readings"."minute_of_day" between 0 and 1439)
);
