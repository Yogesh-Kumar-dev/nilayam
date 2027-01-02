ALTER TABLE `shopping_notes` ADD `dated_on` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `shopping_notes` ADD `day_number` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
UPDATE `shopping_notes` SET `dated_on` = date(`created_at`, 'unixepoch', 'localtime');--> statement-breakpoint
UPDATE `shopping_notes` SET `day_number` = (SELECT count(*) FROM `shopping_notes` AS `earlier` WHERE `earlier`.`dated_on` = `shopping_notes`.`dated_on` AND `earlier`.`id` <= `shopping_notes`.`id`);
