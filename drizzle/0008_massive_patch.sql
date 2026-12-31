CREATE TABLE `contact_issues` (
	`contact_id` integer NOT NULL,
	`issue_id` integer NOT NULL,
	PRIMARY KEY(`contact_id`, `issue_id`),
	FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`issue_id`) REFERENCES `health_issues`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `contact_issues_issue_idx` ON `contact_issues` (`issue_id`);--> statement-breakpoint
CREATE TABLE `contact_phones` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`contact_id` integer NOT NULL,
	`label` text NOT NULL,
	`number` text NOT NULL,
	FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "contact_phones_number_ck" CHECK(length(trim("contact_phones"."number")) > 0)
);
--> statement-breakpoint
CREATE INDEX `contact_phones_contact_idx` ON `contact_phones` (`contact_id`);--> statement-breakpoint
CREATE TABLE `contact_things` (
	`contact_id` integer NOT NULL,
	`thing_id` integer NOT NULL,
	PRIMARY KEY(`contact_id`, `thing_id`),
	FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`thing_id`) REFERENCES `things`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `contact_things_thing_idx` ON `contact_things` (`thing_id`);--> statement-breakpoint
CREATE TABLE `contacts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`group` text NOT NULL,
	`name` text NOT NULL,
	`role` text DEFAULT '' NOT NULL,
	`address` text DEFAULT '' NOT NULL,
	`map_link` text,
	`note` text DEFAULT '' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT "contacts_name_ck" CHECK(length(trim("contacts"."name")) > 0),
	CONSTRAINT "contacts_link_ck" CHECK("contacts"."map_link" is null or "contacts"."map_link" like 'https://%')
);
--> statement-breakpoint
ALTER TABLE `special_dates` ADD `contact_id` integer REFERENCES contacts(id) ON DELETE set null;