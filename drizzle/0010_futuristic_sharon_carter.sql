CREATE TABLE `budgets` (
	`month` text NOT NULL,
	`only_this` integer NOT NULL,
	`amount` integer NOT NULL,
	PRIMARY KEY(`month`, `only_this`),
	CONSTRAINT "budgets_amount_ck" CHECK("budgets"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE `expenses` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kind` text NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`amount` integer NOT NULL,
	`day` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT "expenses_amount_ck" CHECK("expenses"."amount" > 0)
);
--> statement-breakpoint
CREATE INDEX `expenses_day_idx` ON `expenses` (`day`);--> statement-breakpoint
CREATE TABLE `regular_days` (
	`regular_id` integer NOT NULL,
	`day` text NOT NULL,
	`skipped` integer DEFAULT false NOT NULL,
	`amount` integer,
	PRIMARY KEY(`regular_id`, `day`),
	FOREIGN KEY (`regular_id`) REFERENCES `regulars`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "regular_days_ck" CHECK("regular_days"."skipped" or "regular_days"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE `regular_prices` (
	`regular_id` integer NOT NULL,
	`starts_on` text NOT NULL,
	`amount` integer NOT NULL,
	PRIMARY KEY(`regular_id`, `starts_on`),
	FOREIGN KEY (`regular_id`) REFERENCES `regulars`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "regular_prices_amount_ck" CHECK("regular_prices"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE `regulars` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`starts_on` text NOT NULL,
	`unit` text NOT NULL,
	`every` integer DEFAULT 1 NOT NULL,
	`days_mask` integer DEFAULT 127 NOT NULL,
	`fixed` integer NOT NULL,
	`ended_on` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT "regulars_name_ck" CHECK(length(trim("regulars"."name")) > 0),
	CONSTRAINT "regulars_every_ck" CHECK("regulars"."every" between 1 and 60),
	CONSTRAINT "regulars_days_ck" CHECK("regulars"."days_mask" between 1 and 127)
);
--> statement-breakpoint
ALTER TABLE `thing_history` ADD `kind` text;