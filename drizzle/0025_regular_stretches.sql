CREATE TABLE `regular_stretches` (
	`regular_id` integer NOT NULL,
	`counts_from` text,
	`ended_on` text NOT NULL,
	`starts_on` text NOT NULL,
	`unit` text NOT NULL,
	`every` integer NOT NULL,
	`days_mask` integer NOT NULL,
	`fixed` integer NOT NULL,
	PRIMARY KEY(`regular_id`, `ended_on`),
	FOREIGN KEY (`regular_id`) REFERENCES `regulars`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `regulars` ADD `counts_from` text;