import { getAvoidedFoods } from '@/features/health/issues';
import type { SyncDb } from '@/shared/db/types';

import type { Avoidable, Diet } from './constants';
import type { Meal } from './plan/fill';
import type { MealCard } from './queries';
import { dishAllergens, dishes, pairingAllergens, pairings } from './schema';

type Avoided = { hide: ReadonlySet<Avoidable>; warn: ReadonlySet<Avoidable> };

const ALLOWED: Record<Diet, readonly Diet[]> = {
  veg: ['veg'],
  egg: ['veg', 'egg'],
  nonveg: ['veg', 'egg', 'nonveg'],
};

/**
 * Fits dishes to the diet and to foods that health issues say to avoid. It goes
 * by how a dish is usually made, so nothing it lets through is known to be safe.
 */
export function getSuitability(
  db: SyncDb,
  diet: Diet,
  { hide, warn }: Avoided = getAvoidedFoods(db),
) {
  const contains = new Map<string, Avoidable[]>();
  const blocked = new Set<string>();

  const add = (key: string, food: Avoidable) => {
    contains.set(key, [...(contains.get(key) ?? []), food]);
    if (hide.has(food)) blocked.add(key);
  };
  for (const row of db.select().from(dishAllergens).all()) add(`dish:${row.dishId}`, row.allergen);
  for (const row of db.select().from(pairingAllergens).all()) {
    add(`pairing:${row.pairingId}`, row.allergen);
  }
  for (const [kind, rows] of [
    ['dish', db.select().from(dishes).all()],
    ['pairing', db.select().from(pairings).all()],
  ] as const) {
    for (const row of rows) {
      const key = `${kind}:${row.id}`;
      if (!ALLOWED[diet].includes(row.diet)) blocked.add(key);
      if (row.isDeepFried) add(key, 'deep_fried');
    }
  }

  const foodsIn = (m: Meal): Avoidable[] => [
    ...new Set(platedKeys(m).flatMap((key) => contains.get(key) ?? [])),
  ];
  return {
    ...suiting((kind, id) => !blocked.has(`${kind}:${id}`)),
    /** Everything tagged on the plate. */
    foodsIn,
    /** Foods on the plate that an issue asks to be warned about. */
    warnings: (m: Meal): Avoidable[] => {
      const foods = foodsIn(m);
      return [...warn].filter((food) => foods.includes(food));
    },
  };
}

const platedKeys = (m: Meal) => [
  ...m.dishIds.map((id) => `dish:${id}`),
  ...[...(m.mainId ? [m.mainId] : []), ...m.extraIds].map((id) => `pairing:${id}`),
];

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

  const meal = (m: Meal): Meal | null => {
    if (m.mainId && !allows('pairing', m.mainId)) return null;
    const dishIds = m.dishIds.filter((id) => allows('dish', id));
    if (dishIds.length === 0) return null;
    return { ...m, dishIds, extraIds: m.extraIds.filter((id) => allows('pairing', id)) };
  };

  return { allows, cards, meal };
}

export type Suitability = ReturnType<typeof getSuitability>;
