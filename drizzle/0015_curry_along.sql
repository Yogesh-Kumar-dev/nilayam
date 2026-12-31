CREATE TABLE `pairing_preference_extras` (
	`preference_id` integer NOT NULL,
	`pairing_id` text NOT NULL,
	PRIMARY KEY(`preference_id`, `pairing_id`),
	FOREIGN KEY (`preference_id`) REFERENCES `pairing_preferences`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`pairing_id`) REFERENCES `pairings`(`id`) ON UPDATE no action ON DELETE cascade
);
