-- What was chosen from the old list stays, in words.
INSERT OR IGNORE INTO `issue_foods` (`issue_id`, `name`) SELECT `issue_id`, CASE `food` WHEN 'peanut' THEN 'Peanuts' WHEN 'tree_nut' THEN 'Tree nuts' WHEN 'dairy' THEN 'Dairy' WHEN 'gluten' THEN 'Wheat and gluten' WHEN 'sesame' THEN 'Sesame' WHEN 'soy' THEN 'Soy' WHEN 'egg' THEN 'Egg' WHEN 'fish' THEN 'Fish' WHEN 'shellfish' THEN 'Prawns and shellfish' WHEN 'deep_fried' THEN 'Deep-fried food' ELSE `food` END FROM `issue_avoids`;--> statement-breakpoint
UPDATE `eater_allergens` SET `allergen` = CASE `allergen` WHEN 'peanut' THEN 'Peanuts' WHEN 'tree_nut' THEN 'Tree nuts' WHEN 'dairy' THEN 'Dairy' WHEN 'gluten' THEN 'Wheat and gluten' WHEN 'sesame' THEN 'Sesame' WHEN 'soy' THEN 'Soy' WHEN 'egg' THEN 'Egg' WHEN 'fish' THEN 'Fish' WHEN 'shellfish' THEN 'Prawns and shellfish' WHEN 'deep_fried' THEN 'Deep-fried food' ELSE `allergen` END;--> statement-breakpoint
-- The catalogue is read again, without its guesses about ingredients.
DELETE FROM `app_meta` WHERE `key` = 'meals.catalogue_version';--> statement-breakpoint
DROP TABLE `issue_avoids`;--> statement-breakpoint
DROP TABLE `dish_allergens`;--> statement-breakpoint
DROP TABLE `pairing_allergens`;--> statement-breakpoint
ALTER TABLE `health_issues` DROP COLUMN `avoid_action`;--> statement-breakpoint
ALTER TABLE `dishes` DROP COLUMN `is_deep_fried`;--> statement-breakpoint
ALTER TABLE `pairings` DROP COLUMN `is_deep_fried`;