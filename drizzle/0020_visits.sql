ALTER TABLE `eaters` ADD `visits` integer DEFAULT false NOT NULL;--> statement-breakpoint
-- Until now, being away was the only sign of it.
UPDATE `eaters` SET `visits` = 1 WHERE `away` = 1;
