import { asc, eq } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';
import { hasDay } from '@/shared/lib/dates';
import type { WatchedLimit } from '@/shared/usage/types';

import { appLimits } from './schema';

export type Limit = typeof appLimits.$inferSelect;
export type LimitInput = Pick<Limit, 'app' | 'name' | 'minutes' | 'daysMask'> & { cover?: boolean };

export const getLimits = (db: SyncDb): Limit[] =>
  db.select().from(appLimits).orderBy(asc(appLimits.name), asc(appLimits.app)).all();

/** Adds a limit or changes the one for that app. Saving it turns it on. */
export function saveLimit(db: SyncDb, limit: LimitInput) {
  const values = { ...limit, cover: limit.cover ?? false, enabled: true };
  db.insert(appLimits)
    .values(values)
    .onConflictDoUpdate({ target: appLimits.app, set: values })
    .run();
}

export const setLimitOn = (db: SyncDb, app: string, enabled: boolean) =>
  db.update(appLimits).set({ enabled }).where(eq(appLimits.app, app)).run();

export const deleteLimit = (db: SyncDb, app: string) =>
  db.delete(appLimits).where(eq(appLimits.app, app)).run();

/** What the phone should watch. Limits that are off are left out. */
export const toWatch = (limits: Limit[]): WatchedLimit[] =>
  limits
    .filter((l) => l.enabled)
    .map(({ app, name, minutes, daysMask, cover }) => ({
      app,
      name,
      minutes,
      days: daysMask,
      cover,
    }));

/** Milliseconds left today, 0 once reached, or null if there is no limit today. */
export function timeLeft(limit: Limit | undefined, spent: number, weekday: number): number | null {
  if (!limit?.enabled || !hasDay(limit.daysMask, weekday)) return null;
  return Math.max(0, limit.minutes * 60_000 - spent);
}
