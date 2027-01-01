CREATE TABLE `plan_entry_more` (
	`entry_id` integer NOT NULL,
	`kind` text NOT NULL,
	`item_id` text NOT NULL,
	`position` integer NOT NULL,
	PRIMARY KEY(`entry_id`, `kind`, `item_id`),
	FOREIGN KEY (`entry_id`) REFERENCES `plan_entries`(`id`) ON UPDATE no action ON DELETE cascade
);
