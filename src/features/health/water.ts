import { desc, eq } from 'drizzle-orm';

import type { WaterSettings } from '@/features/reminders/settings';
import type { SyncDb } from '@/shared/db/types';

import { waterGlasses } from './schema';


export const countGlasses = (db: SyncDb, day: string) =>
  db.select().from(waterGlasses).where(eq(waterGlasses.day, day)).all().length;

export function drinkGlass(db: SyncDb, day: string, now: number, id = `tap:${now}`) {
  db.insert(waterGlasses).values({ id, day, drunkAt: now }).onConflictDoNothing().run();
}

export function undoGlass(db: SyncDb, day: string) {
  const last = db
    .select()
    .from(waterGlasses)
    .where(eq(waterGlasses.day, day))
    .orderBy(desc(waterGlasses.drunkAt))
    .limit(1)
    .get();
  if (last) db.delete(waterGlasses).where(eq(waterGlasses.id, last.id)).run();
}

/** The times of day for water reminders. */
export function waterTimes({ from, to, everyMinutes }: WaterSettings): number[] {
  const times: number[] = [];
  for (let time = from; time <= to; time += everyMinutes) times.push(time);
  return times;
}
