CREATE TABLE `eater_allergens` (
	`contact_id` integer NOT NULL,
	`allergen` text NOT NULL,
	PRIMARY KEY(`contact_id`, `allergen`),
	FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `eater_answers` (
	`contact_id` integer NOT NULL,
	`kind` text NOT NULL,
	`item_id` text NOT NULL,
	`eats` integer NOT NULL,
	PRIMARY KEY(`contact_id`, `kind`, `item_id`),
	FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `eaters` (
	`contact_id` integer PRIMARY KEY NOT NULL,
	`at_home` integer DEFAULT true NOT NULL,
	`away` integer DEFAULT false NOT NULL,
	`diet` text NOT NULL,
	FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade
);
