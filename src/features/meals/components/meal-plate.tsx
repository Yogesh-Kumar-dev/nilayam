import type { Meal } from '../plan/fill';
import { Plate } from './plate';

/** The plate for a planned meal: its base, then the curry, then the extras. */
export function MealPlate({ meal, size }: { meal: Meal; size: number }) {
  return (
    <Plate
      dishIds={meal.dishIds}
      pairingIds={meal.mainId ? [meal.mainId, ...meal.extraIds] : meal.extraIds}
      size={size}
    />
  );
}
