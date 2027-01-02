import { and, asc, eq, gte, lte } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';
import { dayKey } from '@/shared/lib/dates';

import { occasions, pastOccasions } from './schema';

export type Occasion = typeof occasions.$inferSelect;
export type OccasionInput = Omit<Occasion, 'id'>;

export const getOccasions = (db: SyncDb): Occasion[] =>
  db.select().from(occasions).orderBy(asc(occasions.day), asc(occasions.minuteOfDay)).all();
export const getOccasion = (db: SyncDb, id: number) =>
  db.select().from(occasions).where(eq(occasions.id, id)).get();

/** Keeps the day it was on, before its row moves to the next one or goes. */
function keepPast(db: SyncDb, id: number, today: string) {
  const old = getOccasion(db, id);
  if (old && old.day < today) {
    db.insert(pastOccasions).values({ name: old.name, day: old.day }).run();
  }
}

export function saveOccasion(
  db: SyncDb,
  input: OccasionInput,
  id?: number,
  today = dayKey(new Date()),
) {
  const values = { ...input, name: input.name.trim(), note: input.note.trim() };
  db.transaction((tx) => {
    if (id === undefined) tx.insert(occasions).values(values).run();
    else {
      if (getOccasion(tx, id)?.day !== input.day) keepPast(tx, id, today);
      tx.update(occasions).set(values).where(eq(occasions.id, id)).run();
    }
  });
}
export const deleteOccasion = (db: SyncDb, id: number, today = dayKey(new Date())) =>
  db.transaction((tx) => {
    keepPast(tx, id, today);
    tx.delete(occasions).where(eq(occasions.id, id)).run();
  });

/** What was on those days, both included, whether or not it has a next date. */
export const getOccasionsOn = (db: SyncDb, from: string, to: string) =>
  [occasions, pastOccasions].flatMap((table) =>
    db
      .select({ name: table.name, day: table.day })
      .from(table)
      .where(and(gte(table.day, from), lte(table.day, to)))
      .all(),
  );
