import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { DATE_KINDS } from './constants';

/** Birthdays, anniversaries and anything else that comes round every year. */
export const specialDates = sqliteTable(
  'special_dates',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    kind: text('kind', { enum: DATE_KINDS }).notNull(),
    month: integer('month').notNull(),
    day: integer('day').notNull(),
    /** The year it started, if known. Gives the age or the number of years. */
    year: integer('year'),
    /** Bits from `NOTICES`. 0 is no reminder. */
    notices: integer('notices').notNull().default(1),
    minuteOfDay: integer('minute_of_day').notNull().default(540),
    createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
  },
  (t) => [
    check('special_dates_name_ck', sql`length(trim(${t.name})) > 0`),
    check('special_dates_month_ck', sql`${t.month} between 1 and 12`),
    check('special_dates_day_ck', sql`${t.day} between 1 and 31`),
    check('special_dates_notices_ck', sql`${t.notices} between 0 and 7`),
    check('special_dates_minute_ck', sql`${t.minuteOfDay} between 0 and 1439`),
  ],
);

/**
 * One row per glass. One added from a notification uses the notification's id,
 * so the same tap can never count twice.
 */
export const waterGlasses = sqliteTable(
  'water_glasses',
  {
    id: text('id').primaryKey(),
    day: text('day').notNull(),
    drunkAt: integer('drunk_at').notNull(),
  },
  (t) => [index('water_glasses_day_idx').on(t.day)],
);
