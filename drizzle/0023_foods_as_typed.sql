CREATE TABLE `issue_foods` (
	`issue_id` integer NOT NULL,
	`name` text NOT NULL,
	PRIMARY KEY(`issue_id`, `name`),
	FOREIGN KEY (`issue_id`) REFERENCES `health_issues`(`id`) ON UPDATE no action ON DELETE cascade
);
