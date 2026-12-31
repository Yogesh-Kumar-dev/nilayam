import { eq } from 'drizzle-orm';

import { appMeta } from '@/shared/db/schema';
import type { SyncDb } from '@/shared/db/types';

/**
 * Dish names are kept in both languages, and both are shown wherever there is room.
 * They are part of the dish, so they don't depend on the language of the app itself.
 */
export const NAMES_FIRST = ['te', 'en'] as const;
export type NamesFirst = (typeof NAMES_FIRST)[number];

const KEY = 'meals.names_first';

export function getNamesFirst(db: SyncDb): NamesFirst {
  const row = db.select().from(appMeta).where(eq(appMeta.key, KEY)).get();
  return row?.value === 'en' ? 'en' : 'te';
}

export function setNamesFirst(db: SyncDb, first: NamesFirst) {
  db.insert(appMeta)
    .values({ key: KEY, value: first })
    .onConflictDoUpdate({ target: appMeta.key, set: { value: first } })
    .run();
}

/** `name` is the one to show when there is room for one. `other` goes under it. */
export type BothNames = { name: string; other: string };

/** Puts a dish's two names in the order chosen in Settings. */
export function getNamer(db: SyncDb) {
  const teluguFirst = getNamesFirst(db) === 'te';
  return ({ name, nameTe }: { name: string; nameTe: string }): BothNames => {
    // One dropped from the list before it had a Telugu name keeps just the one.
    if (!nameTe) return { name, other: '' };
    return teluguFirst ? { name: nameTe, other: name } : { name, other: nameTe };
  };
}
