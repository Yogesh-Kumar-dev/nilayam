import type { SyncDb } from '@/shared/db/types';

import { dishes, pairings } from '../schema';
import type { Meal } from './fill';

export type Names = { dishes: Map<string, string>; pairings: Map<string, string> };

export const getNames = (db: SyncDb): Names => ({
  dishes: new Map(db.select().from(dishes).all().map((d) => [d.id, d.name])),
  pairings: new Map(db.select().from(pairings).all().map((p) => [p.id, p.name])),
});

/** ["rice", "rasam"] as "Rice, rasam". */
export const listBeside = (names: string[]) => {
  const text = names.join(', ').toLowerCase();
  return text ? text[0].toUpperCase() + text.slice(1) : 'On its own';
};

/** "Gutti vankaya" and "Rice, rasam", or "Idly" and "Sambar". */
export function describeMeal(meal: Meal, names: Names): { title: string; detail: string } {
  const dishNames = meal.dishIds.map((id) => names.dishes.get(id) ?? id);
  const extras = meal.extraIds.map((id) => names.pairings.get(id) ?? id);
  const title = meal.mainId ? (names.pairings.get(meal.mainId) ?? meal.mainId) : dishNames.join('');
  return { title, detail: listBeside([...(meal.mainId ? dishNames : []), ...extras]) };
}
