import type { SyncDb } from '@/shared/db/types';

import { getNamer, type BothNames } from '../names';
import { dishes, pairings } from '../schema';
import { basesOf, dishesOf, type Meal } from './fill';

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

/** "అన్నం, చారు (rice, chaaru)", in whichever order was chosen. */
export function listBeside(names: readonly BothNames[]): string {
  const join = (list: string[]) => list.filter(Boolean).join(', ').toLowerCase();
  const first = join(names.map((n) => n.name));
  const other = join(names.map((n) => n.other));
  if (!first) return 'On its own';
  return `${first[0].toUpperCase()}${first.slice(1)}${other && ` (${other})`}`;
}

/** What a meal is called, in both languages, and what goes with it. */
export type Described = { title: string; other: string; detail: string };

/** "Gutti vankaya" and "Rice, rasam", or "Idly + Garelu" and "Sambar". */
export function describeMeal(meal: Meal, names: Names): Described {
  const find = (from: Map<string, BothNames>, id: string) =>
    from.get(id) ?? { name: id, other: '' };
  const cooked = dishesOf(meal).map((d) =>
    find(d.kind === 'curry' ? names.pairings : names.dishes, d.id),
  );
  const title = cooked.map((c) => c.name).join(' + ');
  const other = cooked
    .map((c) => c.other)
    .filter(Boolean)
    .join(' + ');
  const beside = [
    ...basesOf(meal).map((id) => find(names.dishes, id)),
    ...meal.extraIds.map((id) => find(names.pairings, id)),
  ];
  return { title, other, detail: listBeside(beside) };
}
