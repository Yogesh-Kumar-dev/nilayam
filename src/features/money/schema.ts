import { sql } from 'drizzle-orm';
import { check, index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { occasions } from '@/features/devotion/schema';

import { MONEY_KINDS, REGULAR_UNITS } from './constants';

// Every amount is in paise.

/** The budget from a month on, or for that month alone. A month is named by its first day. */
export const budgets = sqliteTable(
  'budgets',
  {
    month: text('month').notNull(),
    onlyThis: integer('only_this', { mode: 'boolean' }).notNull(),
    amount: integer('amount').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.month, t.onlyThis] }),
    check('budgets_amount_ck', sql`${t.amount} > 0`),
  ],
);

/** Money kept aside for one thing that doesn't come every month, such as a festival. */
export const envelopes = sqliteTable(
  'envelopes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** By its first day, as for a budget. */
    month: text('month').notNull(),
    name: text('name').notNull(),
    amount: integer('amount').notNull(),
    /** Paid bit by bit, such as a festival or a trip, and not with one bill. */
    many: integer('many', { mode: 'boolean' }).notNull().default(false),
    /** The festival in Devotion it is for. Devotion keeps the date, and no money. */
    occasionId: integer('occasion_id').references(() => occasions.id, { onDelete: 'set null' }),
    /** Over. What wasn't used is everyday money again. */
    closed: integer('closed', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [
    index('envelopes_month_idx').on(t.month),
    check('envelopes_name_ck', sql`length(trim(${t.name})) > 0`),
    check('envelopes_amount_ck', sql`${t.amount} > 0`),
  ],
);

/** One-off payments. What was spent on a thing is in `thing_history` instead. */
export const expenses = sqliteTable(
  'expenses',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    kind: text('kind', { enum: MONEY_KINDS }).notNull(),
    name: text('name').notNull().default(''),
    amount: integer('amount').notNull(),
    day: text('day').notNull(),
    /** Null for everyday money. */
    envelopeId: integer('envelope_id').references(() => envelopes.id, { onDelete: 'set null' }),
    createdAt: integer('created_at')
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index('expenses_day_idx').on(t.day), check('expenses_amount_ck', sql`${t.amount} > 0`)],
);

/** Milk, wifi and the like. Their days are worked out, never stored one by one. */
export const regulars = sqliteTable(
  'regulars',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    kind: text('kind', { enum: MONEY_KINDS }).notNull(),
    startsOn: text('starts_on').notNull(),
    unit: text('unit', { enum: REGULAR_UNITS }).notNull(),
    every: integer('every').notNull().default(1),
    /** Which weekdays, for one that comes every day. */
    daysMask: integer('days_mask').notNull().default(127),
    /** Off for a bill that changes, so we ask how much it was. */
    fixed: integer('fixed', { mode: 'boolean' }).notNull(),
    /** Its last day, once stopped. Earlier days still count. */
    endedOn: text('ended_on'),
    /** Days before this are in `regular_stretches`. Null while nothing has changed. */
    countsFrom: text('counts_from'),
    createdAt: integer('created_at')
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    check('regulars_name_ck', sql`length(trim(${t.name})) > 0`),
    check('regulars_every_ck', sql`${t.every} between 1 and 60`),
    check('regulars_days_ck', sql`${t.daysMask} between 1 and 127`),
  ],
);

/** How it came round before a change or a stop, so its old days stay as they were. */
export const regularStretches = sqliteTable(
  'regular_stretches',
  {
    regularId: integer('regular_id')
      .notNull()
      .references(() => regulars.id, { onDelete: 'cascade' }),
    /** Null for the first one, which counts from the day it starts. */
    countsFrom: text('counts_from'),
    /** Its last day. */
    endedOn: text('ended_on').notNull(),
    startsOn: text('starts_on').notNull(),
    unit: text('unit', { enum: REGULAR_UNITS }).notNull(),
    every: integer('every').notNull(),
    daysMask: integer('days_mask').notNull(),
    fixed: integer('fixed', { mode: 'boolean' }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.regularId, t.endedOn] })],
);

/** What it costs from a day on, so a new price leaves the past alone. */
export const regularPrices = sqliteTable(
  'regular_prices',
  {
    regularId: integer('regular_id')
      .notNull()
      .references(() => regulars.id, { onDelete: 'cascade' }),
    startsOn: text('starts_on').notNull(),
    amount: integer('amount').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.regularId, t.startsOn] }),
    check('regular_prices_amount_ck', sql`${t.amount} > 0`),
  ],
);

/** A day that was different: skipped, or with its own amount. */
export const regularDays = sqliteTable(
  'regular_days',
  {
    regularId: integer('regular_id')
      .notNull()
      .references(() => regulars.id, { onDelete: 'cascade' }),
    day: text('day').notNull(),
    skipped: integer('skipped', { mode: 'boolean' }).notNull().default(false),
    amount: integer('amount'),
  },
  (t) => [
    primaryKey({ columns: [t.regularId, t.day] }),
    check('regular_days_ck', sql`${t.skipped} or ${t.amount} > 0`),
  ],
);
