import { sql } from 'drizzle-orm';
import { check, index, integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { DOSE_OUTCOMES, FOOD_TIMINGS, ISSUE_KINDS } from './constants';

const now = sql`(unixepoch())`;

/** Days are YYYY-MM-DD in local time. An issue with an end day is in the past. */
export const healthIssues = sqliteTable(
  'health_issues',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    kind: text('kind', { enum: ISSUE_KINDS }).notNull(),
    /** Unknown for many long-term issues. */
    startedOn: text('started_on'),
    endedOn: text('ended_on'),
    note: text('note').notNull().default(''),
    createdAt: integer('created_at').notNull().default(now),
  },
  (t) => [
    check('health_issues_name_ck', sql`length(trim(${t.name})) > 0`),
    check(
      'health_issues_days_ck',
      sql`${t.endedOn} is null or ${t.startedOn} is null or ${t.endedOn} >= ${t.startedOn}`,
    ),
  ],
);

/** Foods to avoid, as someone typed them. */
export const issueFoods = sqliteTable(
  'issue_foods',
  {
    issueId: integer('issue_id')
      .notNull()
      .references(() => healthIssues.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
  },
  (t) => [primaryKey({ columns: [t.issueId, t.name] })],
);

export const medicines = sqliteTable(
  'medicines',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    /** As written on the prescription, such as "1 tablet" or "10 ml". */
    dose: text('dose').notNull(),
    issueId: integer('issue_id').references(() => healthIssues.id, { onDelete: 'set null' }),
    food: text('food', { enum: FOOD_TIMINGS }).notNull().default('any'),
    startsOn: text('starts_on').notNull(),
    /** The last day to take it. Empty while it is ongoing. */
    endsOn: text('ends_on'),
    /** One bit per day, Monday = 1 up to Sunday = 64. 127 is every day. */
    daysMask: integer('days_mask').notNull().default(127),
    remind: integer('remind', { mode: 'boolean' }).notNull().default(true),
    createdAt: integer('created_at').notNull().default(now),
  },
  (t) => [
    index('medicines_issue_idx').on(t.issueId),
    check('medicines_name_ck', sql`length(trim(${t.name})) > 0`),
    check('medicines_days_ck', sql`${t.daysMask} between 1 and 127`),
  ],
);

export const medicineTimes = sqliteTable(
  'medicine_times',
  {
    medicineId: integer('medicine_id')
      .notNull()
      .references(() => medicines.id, { onDelete: 'cascade' }),
    /** Minutes after midnight, local time. */
    minuteOfDay: integer('minute_of_day').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.medicineId, t.minuteOfDay] }),
    check('medicine_times_minute_ck', sql`${t.minuteOfDay} between 0 and 1439`),
  ],
);

/**
 * How much of an ongoing medicine is at home, as of when it was last counted or bought.
 * What is left now is always worked out from the doses since. Without a row nobody wants
 * to be reminded to buy more.
 */
export const medicineStock = sqliteTable(
  'medicine_stock',
  {
    medicineId: integer('medicine_id')
      .primaryKey()
      .references(() => medicines.id, { onDelete: 'cascade' }),
    amount: real('amount').notNull(),
    /** Used for each dose, in the same measure: tablets, or ml. */
    each: real('each').notNull(),
    /** In a full pack, offered again the next time they buy it. */
    pack: real('pack').notNull(),
    /** Only judged by eye, so it has to be counted once before it runs out. */
    guess: integer('guess', { mode: 'boolean' }).notNull().default(false),
    countedOn: text('counted_on').notNull(),
    /** Minutes after midnight, local time. */
    countedAt: integer('counted_at').notNull(),
    daysBefore: integer('days_before').notNull().default(2),
    /** The day they said "not now". It comes back the day after. */
    quietOn: text('quiet_on'),
  },
  (t) => [
    check(
      'medicine_stock_amounts_ck',
      sql`${t.amount} >= 0 and ${t.each} > 0 and ${t.pack} > 0 and ${t.daysBefore} >= 0`,
    ),
  ],
);

/**
 * A dose that was taken or skipped. Keeps its planned time and amount, so changing the
 * medicine later never hides a dose or rewrites what was taken.
 */
export const doseLogs = sqliteTable(
  'dose_logs',
  {
    medicineId: integer('medicine_id')
      .notNull()
      .references(() => medicines.id, { onDelete: 'cascade' }),
    day: text('day').notNull(),
    minuteOfDay: integer('minute_of_day').notNull(),
    dose: text('dose').notNull(),
    /** When it was ticked off, as minutes after midnight. */
    takenAt: integer('taken_at').notNull(),
    outcome: text('outcome', { enum: DOSE_OUTCOMES }).notNull().default('taken'),
  },
  (t) => [
    primaryKey({ columns: [t.medicineId, t.day, t.minuteOfDay] }),
    index('dose_logs_day_idx').on(t.day),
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
