CREATE TABLE `paper_pages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`paper_id` integer NOT NULL,
	`position` integer NOT NULL,
	`thumb` text NOT NULL,
	`data` text NOT NULL,
	FOREIGN KEY (`paper_id`) REFERENCES `papers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `paper_pages_paper_idx` ON `paper_pages` (`paper_id`,`position`);--> statement-breakpoint
CREATE TABLE `papers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`thing_id` integer,
	`issue_id` integer,
	`due_id` integer,
	`ends_on` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`thing_id`) REFERENCES `things`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`issue_id`) REFERENCES `health_issues`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`due_id`) REFERENCES `thing_dues`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "papers_name_ck" CHECK(length(trim("papers"."name")) > 0),
	CONSTRAINT "papers_owner_ck" CHECK("papers"."thing_id" is null or "papers"."issue_id" is null)
);
--> statement-breakpoint
CREATE INDEX `papers_thing_idx` ON `papers` (`thing_id`);--> statement-breakpoint
CREATE INDEX `papers_issue_idx` ON `papers` (`issue_id`);--> statement-breakpoint
CREATE INDEX `papers_due_idx` ON `papers` (`due_id`);