CREATE TABLE `pradakshina_logs` (
	`pradakshina_id` integer NOT NULL,
	`day` text NOT NULL,
	`count` integer NOT NULL,
	PRIMARY KEY(`pradakshina_id`, `day`),
	FOREIGN KEY (`pradakshina_id`) REFERENCES `pradakshinas`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "pradakshina_logs_count_ck" CHECK("pradakshina_logs"."count" >= 0)
);
--> statement-breakpoint
CREATE TABLE `pradakshinas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`god` text NOT NULL,
	`temple_id` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`temple_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "pradakshinas_god_ck" CHECK(length(trim("pradakshinas"."god")) > 0)
);
--> statement-breakpoint
CREATE INDEX `pradakshinas_temple_idx` ON `pradakshinas` (`temple_id`);