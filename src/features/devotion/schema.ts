import { sql } from 'drizzle-orm';
import { check, index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { PARTS, REMINDS, WAYS } from './constants';

/** Something read, sung or said on some days, in any language and any faith. */
export const readings = sqliteTable(
  'readings',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    way: text('way', { enum: WAYS }).notNull(),
    words: text('words').notNull().default(''),
    /** The same words in other letters, for someone who can't read the first. */
    otherWords: text('other_words').notNull().default(''),
    times: integer('times').notNull().default(1),
    part: text('part', { enum: PARTS }).notNull(),
    /** One bit for each weekday, Monday first. */
    daysMask: integer('days_mask').notNull().default(127),
    remind: text('remind', { enum: REMINDS }).notNull().default('no'),
    minuteOfDay: integer('minute_of_day').notNull(),
    /** The page of the book it was left on, from 0. */
    page: integer('page').notNull().default(0),
    createdAt: integer('created_at')
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    check('readings_name_ck', sql`length(trim(${t.name})) > 0`),
    check('readings_times_ck', sql`${t.times} between 1 and 1008`),
    check('readings_days_ck', sql`${t.daysMask} between 1 and 127`),
    check('readings_minute_ck', sql`${t.minuteOfDay} between 0 and 1439`),
  ],
);

/** JPEGs in base64, as for papers. */
export const readingPages = sqliteTable(
  'reading_pages',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    readingId: integer('reading_id')
      .notNull()
      .references(() => readings.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    thumb: text('thumb').notNull(),
    data: text('data').notNull(),
  },
  (t) => [index('reading_pages_reading_idx').on(t.readingId, t.position)],
);

/** Today's lamps. Older days are cleared, since nobody is keeping score. */
export const readingLogs = sqliteTable(
  'reading_logs',
  {
    readingId: integer('reading_id')
      .notNull()
      .references(() => readings.id, { onDelete: 'cascade' }),
    day: text('day').notNull(),
    /** How far the counting got, to carry on later. */
    count: integer('count').notNull().default(0),
    litAt: integer('lit_at'),
  },
  (t) => [primaryKey({ columns: [t.readingId, t.day] })],
);

/** A festival or a pooja. Many move each year, so the person sets the date. */
export const occasions = sqliteTable(
  'occasions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    day: text('day').notNull(),
    /** Null for the whole day. */
    minuteOfDay: integer('minute_of_day'),
    /** Bits from `NOTICES`. 0 is no reminder. */
    notices: integer('notices').notNull(),
    note: text('note').notNull().default(''),
  },
  (t) => [
    check('occasions_name_ck', sql`length(trim(${t.name})) > 0`),
    check('occasions_minute_ck', sql`${t.minuteOfDay} between 0 and 1439`),
    check('occasions_notices_ck', sql`${t.notices} between 0 and 7`),
  ],
);
