import { asc, eq } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';

import { mealSlots } from '../schema';

export type Slot = typeof mealSlots.$inferSelect;
export const MAX_SNACK_SLOTS = 5;
export const EVERY_DAY = 127;

export const isOnDay = (slot: Slot, weekday: number) => (slot.daysMask & (1 << weekday)) !== 0;
export const toggleDay = (slot: Slot, weekday: number) => slot.daysMask ^ (1 << weekday);
export const daysCount = (slot: Slot) =>
  [0, 1, 2, 3, 4, 5, 6].filter((weekday) => isOnDay(slot, weekday)).length;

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
    .values({ id: `snack-${number}`, mealType: 'snack', name: 'Snack', minuteOfDay: 16 * 60 })
    .run();
}

/** Also removes what was planned for it. */
export function removeSlot(db: SyncDb, id: string) {
  db.delete(mealSlots).where(eq(mealSlots.id, id)).run();
}
