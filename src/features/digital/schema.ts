import { sql } from 'drizzle-orm';
import { check, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { MAX_MINUTES, MIN_MINUTES } from './constants';

/** How long an app may be used each day. How long it was used is never stored. */
export const appLimits = sqliteTable(
  'app_limits',
  {
    /** The package name. */
    app: text('app').primaryKey(),
    /** Kept so a limit still has a name if the app is removed for a while. */
    name: text('name').notNull(),
    minutes: integer('minutes').notNull(),
    /** One bit per day, Monday = 1. */
    daysMask: integer('days_mask').notNull().default(127),
    enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
    createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
  },
  (t) => [
    check(
      'app_limits_minutes_ck',
      sql`${t.minutes} between ${sql.raw(String(MIN_MINUTES))} and ${sql.raw(String(MAX_MINUTES))}`,
    ),
    check('app_limits_days_ck', sql`${t.daysMask} between 1 and 127`),
  ],
);
