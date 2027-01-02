CREATE TABLE `medicine_stock` (
	`medicine_id` integer PRIMARY KEY NOT NULL,
	`amount` real NOT NULL,
	`each` real NOT NULL,
	`pack` real NOT NULL,
	`guess` integer DEFAULT false NOT NULL,
	`counted_on` text NOT NULL,
	`counted_at` integer NOT NULL,
	`days_before` integer DEFAULT 2 NOT NULL,
	`quiet_on` text,
	FOREIGN KEY (`medicine_id`) REFERENCES `medicines`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "medicine_stock_amounts_ck" CHECK("medicine_stock"."amount" >= 0 and "medicine_stock"."each" > 0 and "medicine_stock"."pack" > 0 and "medicine_stock"."days_before" >= 0)
);
