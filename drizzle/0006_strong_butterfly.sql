CREATE TABLE `logins` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`username` text DEFAULT '' NOT NULL,
	`password` text NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`changed_at` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT "logins_name_ck" CHECK(length(trim("logins"."name")) > 0),
	CONSTRAINT "logins_password_ck" CHECK(length("logins"."password") > 0)
);
