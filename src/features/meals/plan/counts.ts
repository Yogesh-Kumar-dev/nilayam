import { MEAL_TYPES, type MealType } from '../constants';
import type { Picks, Place } from './fill';

export type Counts = Record<MealType, { picked: number; needed: number }>;

export function countPicks(places: readonly Place[], picks: Picks): Counts {
  const count = (meal: MealType) => ({
    picked: picks[meal].length,
    needed: places.filter((p) => p.mealType === meal).length,
  });
  return Object.fromEntries(MEAL_TYPES.map((meal) => [meal, count(meal)])) as Counts;
}

/** Whether filling would change anything: an empty meal with picks to use. */
export const canFill = (places: readonly Place[], picks: Picks) =>
  places.some((p) => p.meal === null && picks[p.mealType].length > 0);
