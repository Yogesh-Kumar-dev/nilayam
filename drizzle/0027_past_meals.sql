CREATE TABLE `past_meals` (
	`day` text NOT NULL,
	`slot_id` text NOT NULL,
	`meal_type` text NOT NULL,
	`name` text NOT NULL,
	`minute_of_day` integer NOT NULL,
	`meal` text,
	`off` text,
	`same_as_lunch` integer DEFAULT false NOT NULL,
	PRIMARY KEY(`day`, `slot_id`)
);
