import type { SyncDb } from '@/shared/db/types';

import type { Diet } from './constants';
import { keepDishes, type Meal } from './plan/fill';
import type { MealCard } from './queries';
import { dishes, pairings } from './schema';

const ALLOWED: Record<Diet, readonly Diet[]> = {
  veg: ['veg'],
  egg: ['veg', 'egg'],
  nonveg: ['veg', 'egg', 'nonveg'],
};

/**
 * Fits dishes to the diet, and to nothing else. What goes into a dish depends on who
 * cooks it, and nobody has told the app, so it never says what one has in it.
 */
export function getSuitability(db: SyncDb, diet: Diet) {
  const blocked = new Set([
    ...db
      .select()
      .from(dishes)
      .all()
      .flatMap((d) => (ALLOWED[diet].includes(d.diet) ? [] : `dish:${d.id}`)),
    ...db
      .select()
      .from(pairings)
      .all()
      .flatMap((p) => (ALLOWED[diet].includes(p.diet) ? [] : `pairing:${p.id}`)),
  ]);
  return suiting((kind, id) => !blocked.has(`${kind}:${id}`));
}

type Allows = (kind: 'dish' | 'pairing', id: string) => boolean;

/** Cards and meals cut down to what `allows` lets through. */
export function suiting(allows: Allows) {
  /** Null if the card doesn't fit. Otherwise only the options that do. */
  const card = (given: MealCard): MealCard | null => {
    const c = { ...given, along: given.along.filter((o) => allows('pairing', o.id)) };
    const isCurry = c.kind === 'curry';
    if (!allows(isCurry ? 'pairing' : 'dish', c.id)) return null;
    const options = c.options.filter((o) => allows(isCurry ? 'dish' : 'pairing', o.id));
    if (!isCurry) return { ...c, options };
    if (options.length === 0) return null;
    // A curry always needs a base, so take the one that is left.
    const hasBase = options.some((o) => o.isDefault);
    return { ...c, options: hasBase ? options : options.map((o) => ({ ...o, isDefault: true })) };
  };

  const cards = (all: readonly MealCard[]) => all.flatMap((c) => card(c) ?? []);

  const meal = (given: Meal): Meal | null => {
    const m = keepDishes(given, (d) => allows(d.kind === 'curry' ? 'pairing' : 'dish', d.id));
    if (!m) return null;
    const dishIds = m.dishIds.filter((id) => allows('dish', id));
    if (dishIds.length === 0) return null;
    return { ...m, dishIds, extraIds: m.extraIds.filter((id) => allows('pairing', id)) };
  };

  return { allows, cards, meal };
}

export type Suitability = ReturnType<typeof getSuitability>;
