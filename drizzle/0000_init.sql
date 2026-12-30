CREATE TABLE `app_meta` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `dish_allergens` (
	`dish_id` text NOT NULL,
	`allergen` text NOT NULL,
	PRIMARY KEY(`dish_id`, `allergen`),
	FOREIGN KEY (`dish_id`) REFERENCES `dishes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `dish_meal_types` (
	`dish_id` text NOT NULL,
	`meal_type` text NOT NULL,
	PRIMARY KEY(`dish_id`, `meal_type`),
	FOREIGN KEY (`dish_id`) REFERENCES `dishes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `dish_meal_types_meal_idx` ON `dish_meal_types` (`meal_type`);--> statement-breakpoint
CREATE TABLE `dish_pairings` (
	`dish_id` text NOT NULL,
	`pairing_id` text NOT NULL,
	`role` text NOT NULL,
	`is_default` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`dish_id`, `pairing_id`),
	FOREIGN KEY (`dish_id`) REFERENCES `dishes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`pairing_id`) REFERENCES `pairings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `dish_pairings_pairing_idx` ON `dish_pairings` (`pairing_id`);--> statement-breakpoint
CREATE TABLE `dish_preference_pairings` (
	`preference_id` integer NOT NULL,
	`pairing_id` text NOT NULL,
	PRIMARY KEY(`preference_id`, `pairing_id`),
	FOREIGN KEY (`preference_id`) REFERENCES `dish_preferences`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`pairing_id`) REFERENCES `pairings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `dish_preferences` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`dish_id` text NOT NULL,
	`meal_type` text NOT NULL,
	`status` text NOT NULL,
	`reason` text,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`dish_id`) REFERENCES `dishes`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "dish_preferences_reason_ck" CHECK("dish_preferences"."reason" is null or "dish_preferences"."status" = 'never')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dish_preferences_dish_meal_uq` ON `dish_preferences` (`dish_id`,`meal_type`);--> statement-breakpoint
CREATE TABLE `dishes` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`about` text NOT NULL,
	`prep_minutes` integer NOT NULL,
	`diet` text NOT NULL,
	`is_base` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE `meal_slots` (
	`id` text PRIMARY KEY NOT NULL,
	`meal_type` text NOT NULL,
	`name` text NOT NULL,
	`minute_of_day` integer NOT NULL,
	`days_mask` integer DEFAULT 127 NOT NULL,
	`enabled` integer DEFAULT true NOT NULL,
	CONSTRAINT "meal_slots_minute_ck" CHECK("meal_slots"."minute_of_day" between 0 and 1439),
	CONSTRAINT "meal_slots_days_ck" CHECK("meal_slots"."days_mask" between 0 and 127)
);
--> statement-breakpoint
CREATE TABLE `pairing_allergens` (
	`pairing_id` text NOT NULL,
	`allergen` text NOT NULL,
	PRIMARY KEY(`pairing_id`, `allergen`),
	FOREIGN KEY (`pairing_id`) REFERENCES `pairings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `pairing_preference_bases` (
	`preference_id` integer NOT NULL,
	`dish_id` text NOT NULL,
	PRIMARY KEY(`preference_id`, `dish_id`),
	FOREIGN KEY (`preference_id`) REFERENCES `pairing_preferences`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`dish_id`) REFERENCES `dishes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `pairing_preferences` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`pairing_id` text NOT NULL,
	`meal_type` text NOT NULL,
	`status` text NOT NULL,
	`reason` text,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`pairing_id`) REFERENCES `pairings`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "pairing_preferences_reason_ck" CHECK("pairing_preferences"."reason" is null or "pairing_preferences"."status" = 'never')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pairing_preferences_pairing_meal_uq` ON `pairing_preferences` (`pairing_id`,`meal_type`);--> statement-breakpoint
CREATE TABLE `pairings` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`about` text NOT NULL,
	`prep_minutes` integer NOT NULL,
	`diet` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `plan_entries` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`plan_id` integer NOT NULL,
	`weekday` integer NOT NULL,
	`slot_id` text NOT NULL,
	FOREIGN KEY (`plan_id`) REFERENCES `week_plans`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`slot_id`) REFERENCES `meal_slots`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "plan_entries_weekday_ck" CHECK("plan_entries"."weekday" between 0 and 6)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `plan_entries_plan_day_slot_uq` ON `plan_entries` (`plan_id`,`weekday`,`slot_id`);--> statement-breakpoint
CREATE INDEX `plan_entries_slot_idx` ON `plan_entries` (`slot_id`);--> statement-breakpoint
CREATE TABLE `plan_entry_dishes` (
	`entry_id` integer NOT NULL,
	`dish_id` text NOT NULL,
	PRIMARY KEY(`entry_id`, `dish_id`),
	FOREIGN KEY (`entry_id`) REFERENCES `plan_entries`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`dish_id`) REFERENCES `dishes`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE TABLE `plan_entry_pairings` (
	`entry_id` integer NOT NULL,
	`pairing_id` text NOT NULL,
	`role` text NOT NULL,
	PRIMARY KEY(`entry_id`, `pairing_id`),
	FOREIGN KEY (`entry_id`) REFERENCES `plan_entries`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`pairing_id`) REFERENCES `pairings`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE TABLE `week_plans` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`starts_on` text NOT NULL,
	`repeats` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `week_plans_start_repeats_uq` ON `week_plans` (`starts_on`,`repeats`);