import { asc, eq } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';

import { mealSlots } from '../schema';

export type Slot = typeof mealSlots.$inferSelect;
export const MAX_SNACK_SLOTS = 5;

/** Every meal time, in the order you eat. */
export const getSlots = (db: SyncDb): Slot[] =>
  db.select().from(mealSlots).orderBy(asc(mealSlots.minuteOfDay), asc(mealSlots.id)).all();

export function updateSlot(
  db: SyncDb,
  id: string,
  change: Partial<Pick<Slot, 'minuteOfDay' | 'daysMask' | 'enabled'>>,
) {
  db.update(mealSlots).set(change).where(eq(mealSlots.id, id)).run();
}

export function addSnackSlot(db: SyncDb) {
  const slots = getSlots(db);
  if (slots.filter((s) => s.mealType === 'snack').length >= MAX_SNACK_SLOTS) return;
  let number = 1;
  while (slots.some((s) => s.id === `snack-${number}`)) number++;
  db.insert(mealSlots)
    .values({ id: `snack-${number}`, mealType: 'snack', name: 'Snacks', minuteOfDay: 11 * 60 })
    .run();
}

/** Also removes what was planned for it. */
export function removeSlot(db: SyncDb, id: string) {
  db.delete(mealSlots).where(eq(mealSlots.id, id)).run();
}
