CREATE TABLE `past_occasions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`day` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `past_occasions_day_idx` ON `past_occasions` (`day`);--> statement-breakpoint
CREATE TABLE `diary_pages` (
	`day` text PRIMARY KEY NOT NULL,
	`words` text DEFAULT '' NOT NULL,
	`thumb` text,
	CONSTRAINT "diary_pages_day_ck" CHECK(length("diary_pages"."day") = 10)
);
--> statement-breakpoint
CREATE TABLE `diary_photos` (
	`day` text PRIMARY KEY NOT NULL,
	`data` text NOT NULL,
	FOREIGN KEY (`day`) REFERENCES `diary_pages`(`day`) ON UPDATE no action ON DELETE cascade
);
