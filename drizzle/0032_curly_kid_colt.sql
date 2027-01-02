CREATE TABLE `envelopes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`month` text NOT NULL,
	`name` text NOT NULL,
	`amount` integer NOT NULL,
	`many` integer DEFAULT false NOT NULL,
	`occasion_id` integer,
	`closed` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`occasion_id`) REFERENCES `occasions`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "envelopes_name_ck" CHECK(length(trim("envelopes"."name")) > 0),
	CONSTRAINT "envelopes_amount_ck" CHECK("envelopes"."amount" > 0)
);
--> statement-breakpoint
CREATE INDEX `envelopes_month_idx` ON `envelopes` (`month`);--> statement-breakpoint
ALTER TABLE `thing_history` ADD `envelope_id` integer REFERENCES envelopes(id) ON DELETE set null;--> statement-breakpoint
ALTER TABLE `expenses` ADD `envelope_id` integer REFERENCES envelopes(id) ON DELETE set null;