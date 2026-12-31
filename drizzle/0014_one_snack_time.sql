UPDATE `meal_slots` SET `name` = 'Snacks' WHERE `meal_type` = 'snack';--> statement-breakpoint
-- The second snack time everyone started with. Gone if it was never changed or planned for.
DELETE FROM `meal_slots` WHERE `id` = 'mid-morning' AND `minute_of_day` = 660 AND `days_mask` = 31
  AND NOT EXISTS (SELECT 1 FROM `plan_entries` WHERE `slot_id` = 'mid-morning');--> statement-breakpoint
-- Otherwise only off, so nothing that was planned is lost.
UPDATE `meal_slots` SET `enabled` = 0 WHERE `id` = 'mid-morning' AND `minute_of_day` = 660 AND `days_mask` = 31;
