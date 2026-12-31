CREATE TABLE `thing_details` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`thing_id` integer NOT NULL,
	`label` text NOT NULL,
	`value` text NOT NULL,
	FOREIGN KEY (`thing_id`) REFERENCES `things`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "thing_details_ck" CHECK(length(trim("thing_details"."label")) > 0 and length(trim("thing_details"."value")) > 0)
);
--> statement-breakpoint
CREATE INDEX `thing_details_thing_idx` ON `thing_details` (`thing_id`);--> statement-breakpoint
CREATE TABLE `thing_dues` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`thing_id` integer NOT NULL,
	`name` text NOT NULL,
	`ends_on` text NOT NULL,
	`every_months` integer,
	`notices` integer NOT NULL,
	`knock` integer DEFAULT false NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`thing_id`) REFERENCES `things`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "thing_dues_name_ck" CHECK(length(trim("thing_dues"."name")) > 0),
	CONSTRAINT "thing_dues_every_ck" CHECK("thing_dues"."every_months" between 1 and 120),
	CONSTRAINT "thing_dues_notices_ck" CHECK("thing_dues"."notices" between 0 and 15)
);
--> statement-breakpoint
CREATE INDEX `thing_dues_thing_idx` ON `thing_dues` (`thing_id`);--> statement-breakpoint
CREATE TABLE `thing_history` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`thing_id` integer NOT NULL,
	`name` text NOT NULL,
	`day` text NOT NULL,
	`cost` integer,
	`note` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`thing_id`) REFERENCES `things`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "thing_history_name_ck" CHECK(length(trim("thing_history"."name")) > 0),
	CONSTRAINT "thing_history_cost_ck" CHECK("thing_history"."cost" >= 0)
);
--> statement-breakpoint
CREATE INDEX `thing_history_thing_idx` ON `thing_history` (`thing_id`,`day`);--> statement-breakpoint
CREATE TABLE `things` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kind` text NOT NULL,
	`picture` text,
	`name` text NOT NULL,
	`inside_id` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`inside_id`) REFERENCES `things`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "things_name_ck" CHECK(length(trim("things"."name")) > 0),
	CONSTRAINT "things_inside_ck" CHECK("things"."inside_id" is null or "things"."inside_id" <> "things"."id")
);
--> statement-breakpoint
CREATE INDEX `things_inside_idx` ON `things` (`inside_id`);--> statement-breakpoint
ALTER TABLE `chores` ADD `thing_id` integer REFERENCES things(id) ON DELETE set null;