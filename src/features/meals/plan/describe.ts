import type { SyncDb } from '@/shared/db/types';

import { getNamer, type BothNames } from '../names';
import { dishes, pairings } from '../schema';
import type { Meal } from './fill';

export type Names = { dishes: Map<string, BothNames>; pairings: Map<string, BothNames> };

export function getNames(db: SyncDb): Names {
  const both = getNamer(db);
  return {
    dishes: new Map(
      db
        .select()
        .from(dishes)
        .all()
        .map((d) => [d.id, both(d)]),
    ),
    pairings: new Map(
      db
        .select()
        .from(pairings)
        .all()
        .map((p) => [p.id, both(p)]),
    ),
  };
}

/** ["rice", "rasam"] as "Rice, rasam". */
export const listBeside = (names: string[]) => {
  const text = names.join(', ').toLowerCase();
  return text ? text[0].toUpperCase() + text.slice(1) : 'On its own';
};

/** What a meal is called, in both languages, and what goes with it. */
export type Described = { title: string; other: string; detail: string };

/** "Gutti vankaya" and "Rice, rasam", or "Idly" and "Sambar". */
export function describeMeal(meal: Meal, names: Names): Described {
  const find = (from: Map<string, BothNames>, id: string) =>
    from.get(id) ?? { name: id, other: '' };
  const onPlate = meal.dishIds.map((id) => find(names.dishes, id));
  const { name: title, other } = meal.mainId
    ? find(names.pairings, meal.mainId)
    : (onPlate.at(0) ?? { name: '', other: '' });
  const beside = [
    ...(meal.mainId ? onPlate : []),
    ...meal.extraIds.map((id) => find(names.pairings, id)),
  ];
  return { title, other, detail: listBeside(beside.map((b) => b.name)) };
}
