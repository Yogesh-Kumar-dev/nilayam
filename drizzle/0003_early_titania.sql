CREATE TABLE `special_dates` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`month` integer NOT NULL,
	`day` integer NOT NULL,
	`year` integer,
	`notices` integer DEFAULT 1 NOT NULL,
	`minute_of_day` integer DEFAULT 540 NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT "special_dates_name_ck" CHECK(length(trim("special_dates"."name")) > 0),
	CONSTRAINT "special_dates_month_ck" CHECK("special_dates"."month" between 1 and 12),
	CONSTRAINT "special_dates_day_ck" CHECK("special_dates"."day" between 1 and 31),
	CONSTRAINT "special_dates_notices_ck" CHECK("special_dates"."notices" between 0 and 7),
	CONSTRAINT "special_dates_minute_ck" CHECK("special_dates"."minute_of_day" between 0 and 1439)
);
--> statement-breakpoint
CREATE TABLE `water_glasses` (
	`id` text PRIMARY KEY NOT NULL,
	`day` text NOT NULL,
	`drunk_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `water_glasses_day_idx` ON `water_glasses` (`day`);--> statement-breakpoint
ALTER TABLE `dose_logs` ADD `outcome` text DEFAULT 'taken' NOT NULL;--> statement-breakpoint
ALTER TABLE `medicines` ADD `remind` integer DEFAULT true NOT NULL;