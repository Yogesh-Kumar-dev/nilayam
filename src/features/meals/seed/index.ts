import { eq, sql } from 'drizzle-orm';

import { appMeta } from '@/shared/db/schema';
import type { SyncDb } from '@/shared/db/types';

import {
  dishAllergens,
  dishes as dishesTable,
  dishMealTypes,
  dishPairings,
  mealSlots,
  pairingAllergens,
  pairings as pairingsTable,
} from '../schema';
import { dishes } from './dishes';
import { DEEP_FRIED } from './deep-fried';
import { curries, sides } from './pairings';
import { telugu } from './telugu';

const VERSION_KEY = 'meals.catalogue_version';
const BASES = ['rice', 'roti'] as const;

/** Changes by itself whenever a dish, side or curry does, so an update always reaches the phone. */
function catalogueMark(): string {
  const text = JSON.stringify([dishes, sides, curries, [...DEEP_FRIED], telugu]);
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return `${text.length}-${(hash >>> 0).toString(36)}`;
}

const defaultSlots = [
  { id: 'breakfast', mealType: 'breakfast', name: 'Breakfast', minuteOfDay: 8 * 60 },
  { id: 'lunch', mealType: 'lunch', name: 'Lunch', minuteOfDay: 13 * 60 },
  { id: 'evening', mealType: 'snack', name: 'Snacks', minuteOfDay: 17 * 60 },
  { id: 'dinner', mealType: 'dinner', name: 'Dinner', minuteOfDay: 20 * 60 },
] satisfies (typeof mealSlots.$inferInsert)[];

/**
 * Loads the dish catalogue. Safe to call on every launch: it does nothing unless
 * the catalogue has changed since. An update changes catalogue rows only, never
 * preferences, plans or meal times. A dish dropped from the data keeps its row,
 * so old plans still show it, but loses its meal types and leaves the decks.
 */
export function seedMeals(db: SyncDb): boolean {
  const current = db.select().from(appMeta).where(eq(appMeta.key, VERSION_KEY)).get();
  const mark = catalogueMark();
  if (current?.value === mark) return false;

  const pairings = [...sides, ...curries];

  db.transaction((tx) => {
    tx.insert(dishesTable)
      .values(
        dishes.map(({ id, name, about, diet, isBase }) => ({
          id,
          name,
          nameTe: telugu[id] ?? '',
          about,
          diet,
          isBase,
          isDeepFried: DEEP_FRIED.has(id),
        })),
      )
      .onConflictDoUpdate({
        target: dishesTable.id,
        set: {
          name: sql`excluded.name`,
          nameTe: sql`excluded.name_te`,
          about: sql`excluded.about`,
          diet: sql`excluded.diet`,
          isDeepFried: sql`excluded.is_deep_fried`,
          isBase: sql`excluded.is_base`,
        },
      })
      .run();

    tx.insert(pairingsTable)
      .values(
        pairings.map(({ id, name, about, diet }) => ({
          id,
          name,
          nameTe: telugu[id] ?? '',
          about,
          diet,
          isDeepFried: DEEP_FRIED.has(id),
        })),
      )
      .onConflictDoUpdate({
        target: pairingsTable.id,
        set: {
          name: sql`excluded.name`,
          nameTe: sql`excluded.name_te`,
          about: sql`excluded.about`,
          diet: sql`excluded.diet`,
          isDeepFried: sql`excluded.is_deep_fried`,
        },
      })
      .run();

    // Nothing the user owns points at these rows, so they can be replaced.
    tx.delete(dishMealTypes).run();
    tx.delete(dishAllergens).run();
    tx.delete(pairingAllergens).run();
    tx.delete(dishPairings).run();

    tx.insert(dishMealTypes)
      .values(dishes.flatMap((d) => d.meals.map((mealType) => ({ dishId: d.id, mealType }))))
      .run();
    tx.insert(dishAllergens)
      .values(dishes.flatMap((d) => d.allergens.map((allergen) => ({ dishId: d.id, allergen }))))
      .run();
    tx.insert(pairingAllergens)
      .values(
        pairings.flatMap((p) => p.allergens.map((allergen) => ({ pairingId: p.id, allergen }))),
      )
      .run();
    tx.insert(dishPairings)
      .values([
        ...dishes.flatMap((d) =>
          d.extras.map((pairingId, sortOrder) => ({
            dishId: d.id,
            pairingId,
            role: 'extra' as const,
            isDefault: d.defaults.includes(pairingId),
            sortOrder,
          })),
        ),
        ...curries.flatMap((c, sortOrder) =>
          BASES.map((dishId) => ({
            dishId,
            pairingId: c.id,
            role: 'main' as const,
            isDefault: c.startsWith === 'both' || c.startsWith === dishId,
            sortOrder,
          })),
        ),
      ])
      .run();

    // Meal times belong to the user after the first launch.
    if (!current) tx.insert(mealSlots).values(defaultSlots).onConflictDoNothing().run();

    tx.insert(appMeta)
      .values({ key: VERSION_KEY, value: mark })
      .onConflictDoUpdate({ target: appMeta.key, set: { value: mark } })
      .run();
  });

  return true;
}
