import { asc, eq, gte } from 'drizzle-orm';

import { appMeta } from '@/shared/db/schema';
import type { SyncDb } from '@/shared/db/types';
import { addDays, mondayOf, weekdayOf } from '@/shared/lib/dates';

import type { Diet } from '../constants';
import { pastMeals, weekPlans } from '../schema';
import { getTable } from '../table';
import { writePast } from './past';
import { getWeek } from './plans';

/** The last day that is written down. */
const KEY = 'meals.kept_until';

/**
 * Writes down every day that is over and isn't yet, from the first week ever planned. Runs
 * when the app opens and when a new day starts, before anything else can be changed.
 */
export function keepPast(db: SyncDb, today: string, diet: Diet) {
  const yesterday = addDays(today, -1);
  const until = db.select().from(appMeta).where(eq(appMeta.key, KEY)).get()?.value;
  if (until === yesterday) return;
  const first = db.select().from(weekPlans).orderBy(asc(weekPlans.startsOn)).limit(1).get();
  if (!until && !first) return;
  db.transaction((tx) => {
    // The phone's date was ahead, so those days aren't over after all.
    tx.delete(pastMeals).where(gte(pastMeals.day, today)).run();
    const table = getTable(tx, diet);
    let day = until ? addDays(until, 1) : (first?.startsOn ?? today);
    while (day <= yesterday) {
      const week = mondayOf(day);
      for (const place of getWeek(tx, week, diet, table).places) {
        const date = addDays(week, place.weekday);
        if (place.weekday >= weekdayOf(day) && date <= yesterday) writePast(tx, date, place);
      }
      day = addDays(week, 7);
    }
    tx.insert(appMeta)
      .values({ key: KEY, value: yesterday })
      .onConflictDoUpdate({ target: appMeta.key, set: { value: yesterday } })
      .run();
  });
}
