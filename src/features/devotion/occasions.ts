import { asc, eq } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';

import { occasions } from './schema';

export type Occasion = typeof occasions.$inferSelect;
export type OccasionInput = Omit<Occasion, 'id'>;

export const getOccasions = (db: SyncDb): Occasion[] =>
  db.select().from(occasions).orderBy(asc(occasions.day), asc(occasions.minuteOfDay)).all();
export const getOccasion = (db: SyncDb, id: number) =>
  db.select().from(occasions).where(eq(occasions.id, id)).get();

export function saveOccasion(db: SyncDb, input: OccasionInput, id?: number) {
  const values = { ...input, name: input.name.trim(), note: input.note.trim() };
  if (id === undefined) db.insert(occasions).values(values).run();
  else db.update(occasions).set(values).where(eq(occasions.id, id)).run();
}
export const deleteOccasion = (db: SyncDb, id: number) =>
  db.delete(occasions).where(eq(occasions.id, id)).run();
