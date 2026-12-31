CREATE TABLE `eater_sides` (
	`contact_id` integer NOT NULL,
	`kind` text NOT NULL,
	`item_id` text NOT NULL,
	`side_id` text NOT NULL,
	PRIMARY KEY(`contact_id`, `kind`, `item_id`, `side_id`),
	FOREIGN KEY (`contact_id`,`kind`,`item_id`) REFERENCES `eater_answers`(`contact_id`,`kind`,`item_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `eater_answers` ADD `reason` text;--> statement-breakpoint
ALTER TABLE `eater_answers` ADD `updated_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `eaters` ADD `tiffin_at_night` integer DEFAULT false NOT NULL;