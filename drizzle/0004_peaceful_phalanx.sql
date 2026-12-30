CREATE TABLE `app_limits` (
	`app` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`minutes` integer NOT NULL,
	`days_mask` integer DEFAULT 127 NOT NULL,
	`enabled` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT "app_limits_minutes_ck" CHECK("app_limits"."minutes" between 5 and 720),
	CONSTRAINT "app_limits_days_ck" CHECK("app_limits"."days_mask" between 1 and 127)
);
