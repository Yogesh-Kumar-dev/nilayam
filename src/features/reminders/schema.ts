import { sql } from 'drizzle-orm';
import { check, index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { CHORE_OUTCOMES, CHORE_UNITS, DATE_KINDS, RINGS } from './constants';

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

/** Things to do around the house, once or again and again. */
export const chores = sqliteTable(
  'chores',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    /** The first day. The others are counted from here. */
    startsOn: text('starts_on').notNull(),
    minuteOfDay: integer('minute_of_day').notNull(),
    unit: text('unit', { enum: CHORE_UNITS }).notNull(),
    /** Every so many of the unit. 1 for a chore done once. */
    every: integer('every').notNull().default(1),
    /** How long it takes, which is when to check back. */
    minutes: integer('minutes').notNull(),
    ring: text('ring', { enum: RINGS }).notNull().default('alarm'),
    createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
  },
  (t) => [
    check('chores_name_ck', sql`length(trim(${t.name})) > 0`),
    check('chores_minute_ck', sql`${t.minuteOfDay} between 0 and 1439`),
    check('chores_every_ck', sql`${t.every} between 1 and 365`),
    check('chores_minutes_ck', sql`${t.minutes} between 1 and 480`),
  ],
);

/** What happened to a chore on one of its days. */
export const choreLogs = sqliteTable(
  'chore_logs',
  {
    choreId: integer('chore_id')
      .notNull()
      .references(() => chores.id, { onDelete: 'cascade' }),
    /** The day it was due, not the day it was done. */
    day: text('day').notNull(),
    startedAt: integer('started_at'),
    /** When to ask whether it is done. */
    checkAt: integer('check_at'),
    outcome: text('outcome', { enum: CHORE_OUTCOMES }),
    finishedAt: integer('finished_at'),
  },
  (t) => [primaryKey({ columns: [t.choreId, t.day] })],
);

/** Alarms put off for a few minutes, by the alarm's id. */
export const snoozes = sqliteTable('snoozes', {
  id: text('id').primaryKey(),
  until: integer('until').notNull(),
});
