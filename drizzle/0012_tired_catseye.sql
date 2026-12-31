CREATE TABLE `contact_socials` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`contact_id` integer NOT NULL,
	`site` text NOT NULL,
	`handle` text NOT NULL,
	FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "contact_socials_handle_ck" CHECK(length(trim("contact_socials"."handle")) > 0)
);
--> statement-breakpoint
CREATE INDEX `contact_socials_contact_idx` ON `contact_socials` (`contact_id`);--> statement-breakpoint
CREATE TABLE `family_links` (
	`a` integer NOT NULL,
	`b` integer NOT NULL,
	`kind` text NOT NULL,
	PRIMARY KEY(`a`, `b`, `kind`),
	FOREIGN KEY (`a`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`b`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "family_links_self_ck" CHECK("family_links"."a" <> "family_links"."b")
);
--> statement-breakpoint
CREATE INDEX `family_links_b_idx` ON `family_links` (`b`);--> statement-breakpoint
CREATE TABLE `note_photos` (
	`note_id` integer PRIMARY KEY NOT NULL,
	`data` text NOT NULL,
	FOREIGN KEY (`note_id`) REFERENCES `person_notes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `person_details` (
	`contact_id` integer PRIMARY KEY NOT NULL,
	`school` text DEFAULT '' NOT NULL,
	`class_name` text DEFAULT '' NOT NULL,
	`house` text DEFAULT '' NOT NULL,
	`allergies` text DEFAULT '' NOT NULL,
	`reaction` text DEFAULT '' NOT NULL,
	`blood` text DEFAULT '' NOT NULL,
	`hospital` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `person_helpers` (
	`contact_id` integer NOT NULL,
	`helper_id` integer NOT NULL,
	`role` text NOT NULL,
	PRIMARY KEY(`contact_id`, `helper_id`, `role`),
	FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`helper_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `person_helpers_helper_idx` ON `person_helpers` (`helper_id`);--> statement-breakpoint
CREATE TABLE `person_notes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`contact_id` integer NOT NULL,
	`kind` text NOT NULL,
	`label` text DEFAULT '' NOT NULL,
	`title` text NOT NULL,
	`detail` text DEFAULT '' NOT NULL,
	`day` text,
	`checked_on` text NOT NULL,
	`ended_on` text,
	`for_birthday` integer DEFAULT false NOT NULL,
	`thumb` text,
	FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "person_notes_title_ck" CHECK(length(trim("person_notes"."title")) > 0)
);
--> statement-breakpoint
CREATE INDEX `person_notes_contact_idx` ON `person_notes` (`contact_id`,`kind`);--> statement-breakpoint
ALTER TABLE `contact_phones` ADD `whatsapp` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `contacts` ADD `photo` text;--> statement-breakpoint
ALTER TABLE `contacts` ADD `family` text;--> statement-breakpoint
ALTER TABLE `contacts` ADD `gender` text;--> statement-breakpoint
ALTER TABLE `contacts` ADD `calls` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `contacts` ADD `passed` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `contacts` ADD `passed_year` integer;