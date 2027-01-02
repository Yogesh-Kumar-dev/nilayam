import { sql } from 'drizzle-orm';
import { check, index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { contacts } from '@/features/household/schema';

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
    /** `times`, `part` and `daysMask` are no longer asked or read. Older homes still have them. */
    times: integer('times').notNull().default(1),
    part: text('part', { enum: PARTS }).notNull().$default(() => 'any'),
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

/** How often it was read each day. Only reading it adds to this. */
export const readingLogs = sqliteTable(
  'reading_logs',
  {
    readingId: integer('reading_id')
      .notNull()
      .references(() => readings.id, { onDelete: 'cascade' }),
    day: text('day').notNull(),
    /** 0 with a `litAt` is once, from before every reading was counted. */
    count: integer('count').notNull().default(0),
    /** When it was last read that day. */
    litAt: integer('lit_at'),
  },
  (t) => [primaryKey({ columns: [t.readingId, t.day] })],
);

/** Rounds of one god in one temple. The temple is a place in the address book. */
export const pradakshinas = sqliteTable(
  'pradakshinas',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    god: text('god').notNull(),
    /** Null once that place is deleted. The count stays. */
    templeId: integer('temple_id').references(() => contacts.id, { onDelete: 'set null' }),
    createdAt: integer('created_at')
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    index('pradakshinas_temple_idx').on(t.templeId),
    check('pradakshinas_god_ck', sql`length(trim(${t.god})) > 0`),
  ],
);

/** How many rounds each day. Only tapping after a round adds to this. */
export const pradakshinaLogs = sqliteTable(
  'pradakshina_logs',
  {
    pradakshinaId: integer('pradakshina_id')
      .notNull()
      .references(() => pradakshinas.id, { onDelete: 'cascade' }),
    day: text('day').notNull(),
    count: integer('count').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.pradakshinaId, t.day] }),
    check('pradakshina_logs_count_ck', sql`${t.count} >= 0`),
  ],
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

/** One that is over, as it was that day. Its row above moves on to the next date. */
export const pastOccasions = sqliteTable(
  'past_occasions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    day: text('day').notNull(),
  },
  (t) => [index('past_occasions_day_idx').on(t.day)],
);
