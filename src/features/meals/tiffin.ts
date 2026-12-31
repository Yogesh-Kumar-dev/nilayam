import { eq } from 'drizzle-orm';

import { appMeta } from '@/shared/db/schema';
import type { SyncDb } from '@/shared/db/types';

import type { MealType } from './constants';
import { readCards, type CardReader, type MealCard } from './queries';

/**
 * Some people have breakfast dishes at night. Their dinners are then the tiffins, and
 * what they said about those at breakfast counts, so nothing is asked twice.
 */
const KEY = 'meals.tiffin_at_night';

/** Whether you do. For the others it is in `eaters`. */
export const getTiffinAtNight = (db: SyncDb): boolean =>
  db.select().from(appMeta).where(eq(appMeta.key, KEY)).get()?.value === 'yes';

export function setTiffinAtNight(db: SyncDb, on: boolean) {
  const value = on ? 'yes' : 'no';
  db.insert(appMeta)
    .values({ key: KEY, value })
    .onConflictDoUpdate({ target: appMeta.key, set: { value } })
    .run();
}

/** Breakfast dishes that aren't dinners anyway, as lemon rice is. */
export function getTiffins(db: SyncDb, cards: CardReader = readCards(db)): MealCard[] {
  const dinners = new Set(cards('dinner').map((c) => `${c.kind}:${c.id}`));
  return cards('breakfast').filter((c) => !dinners.has(`${c.kind}:${c.id}`));
}

/** Where your own likes for a meal are kept. */
export const keptUnder = (db: SyncDb, meal: MealType): MealType =>
  meal === 'dinner' && getTiffinAtNight(db) ? 'breakfast' : meal;
