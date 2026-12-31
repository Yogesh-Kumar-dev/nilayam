import { and, gt, lt } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';

import { snoozes } from './schema';

const DAY = 24 * 60 * 60_000;

export function snooze(db: SyncDb, id: string, until: number) {
  // Old ones no longer mean anything.
  db.delete(snoozes).where(and(gt(snoozes.until, 1), lt(snoozes.until, until - DAY))).run();
  db.insert(snoozes)
    .values({ id, until })
    .onConflictDoUpdate({ target: snoozes.id, set: { until } })
    .run();
}
export const getSnoozes = (db: SyncDb) =>
  new Map(db.select().from(snoozes).all().map((s) => [s.id, s.until]));

/** Someone has seen it, so it stops ringing. Put off to a time long gone. */
export const acknowledge = (db: SyncDb, id: string) => snooze(db, id, 1);
