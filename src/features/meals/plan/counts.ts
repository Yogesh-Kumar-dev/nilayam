import { MEAL_TYPES, type MealType } from '../constants';
import { lunchFor, type Meal, type Picks, type Place } from './fill';

export type Counts = Record<MealType, { picked: number; needed: number }>;

export function countPicks(places: readonly Place[], picks: Picks): Counts {
  const count = (meal: MealType) => ({
    picked: picks[meal].length,
    needed: places.filter((p) => p.mealType === meal).length,
  });
  return Object.fromEntries(MEAL_TYPES.map((meal) => [meal, count(meal)])) as Counts;
}

/** Whether filling would change anything: a meal not decided yet with picks to use. */
export const canFill = (places: readonly Place[], picks: Picks) =>
  places.some((p) => p.meal === null && !p.off && picks[p.mealType].length > 0);

/**
 * The next meal nobody has decided, once `at` is `meal`. A dinner that will follow
 * that lunch is decided too.
 */
export function nextOpen<T extends Place>(
  places: readonly T[],
  at: T,
  meal: Meal | null,
  allTiffin: boolean,
): T | undefined {
  const then = places.map((p) => (p === at ? { ...p, meal } : p));
  return places
    .slice(places.indexOf(at) + 1)
    .find((p) => !p.meal && !p.off && (allTiffin || !lunchFor(then, p)));
}
