CREATE TABLE `shopping_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`note_id` integer NOT NULL,
	`name` text NOT NULL,
	`got` integer DEFAULT false NOT NULL,
	`unpacked` integer DEFAULT false NOT NULL,
	`kind` text NOT NULL,
	`expense_id` integer,
	`medicine_id` integer,
	`from_id` integer,
	FOREIGN KEY (`note_id`) REFERENCES `shopping_notes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`expense_id`) REFERENCES `expenses`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`medicine_id`) REFERENCES `medicines`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `shopping_items_note_idx` ON `shopping_items` (`note_id`);--> statement-breakpoint
CREATE TABLE `shopping_notes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`state` text DEFAULT 'waiting' NOT NULL,
	`app` text,
	`done_on` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `shopping_notes_one_out` ON `shopping_notes` (`state`) WHERE "shopping_notes"."state" = 'out';