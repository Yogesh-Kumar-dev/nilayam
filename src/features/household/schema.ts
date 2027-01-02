import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  type AnySQLiteColumn,
} from 'drizzle-orm/sqlite-core';

import { RINGS } from '@/features/reminders/constants';

import { MONEY_KINDS } from '@/features/money/constants';
import { envelopes } from '@/features/money/schema';
import { healthIssues } from '@/features/health/schema';

import { CHORE_OUTCOMES, CHORE_UNITS, CONTACT_GROUPS, DATE_KINDS, THING_KINDS } from './constants';

/** What the person owns: vehicles, homes, appliances and so on. */
export const things = sqliteTable(
  'things',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    kind: text('kind', { enum: THING_KINDS }).notNull(),
    /** A key from `catalogue.ts`, or null for something without a picture yet. */
    picture: text('picture'),
    name: text('name').notNull(),
    /** The home it is in. */
    insideId: integer('inside_id').references((): AnySQLiteColumn => things.id, {
      onDelete: 'set null',
    }),
    createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
  },
  (t) => [
    index('things_inside_idx').on(t.insideId),
    check('things_name_ck', sql`length(trim(${t.name})) > 0`),
    check('things_inside_ck', sql`${t.insideId} is null or ${t.insideId} <> ${t.id}`),
  ],
);

/** A number plate, a serial number, an account number. */
export const thingDetails = sqliteTable(
  'thing_details',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    thingId: integer('thing_id')
      .notNull()
      .references(() => things.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    value: text('value').notNull(),
  },
  (t) => [
    index('thing_details_thing_idx').on(t.thingId),
    check('thing_details_ck', sql`length(trim(${t.label})) > 0 and length(trim(${t.value})) > 0`),
  ],
);

/** Something with an end date, such as insurance or a warranty. */
export const thingDues = sqliteTable(
  'thing_dues',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    thingId: integer('thing_id')
      .notNull()
      .references(() => things.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    endsOn: text('ends_on').notNull(),
    /** Months until the next one. Null if it comes only once. */
    everyMonths: integer('every_months'),
    /** Bits from `DUE_NOTICES`. 0 is no reminder. */
    notices: integer('notices').notNull(),
    /** An alarm on the day, not only a notification. */
    knock: integer('knock', { mode: 'boolean' }).notNull().default(false),
    /** Such as "or at 30,000 km". */
    note: text('note').notNull().default(''),
  },
  (t) => [
    index('thing_dues_thing_idx').on(t.thingId),
    check('thing_dues_name_ck', sql`length(trim(${t.name})) > 0`),
    check('thing_dues_every_ck', sql`${t.everyMonths} between 1 and 120`),
    check('thing_dues_notices_ck', sql`${t.notices} between 0 and 15`),
  ],
);

/** What was done for a thing, when, and what it cost. */
export const thingHistory = sqliteTable(
  'thing_history',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    thingId: integer('thing_id')
      .notNull()
      .references(() => things.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    day: text('day').notNull(),
    /** In paise, so nothing is lost to rounding. Counts as spending in Money. */
    cost: integer('cost'),
    /** What Money puts it under. Null goes by the kind of thing. */
    kind: text('kind', { enum: MONEY_KINDS }),
    note: text('note').notNull().default(''),
    /** What was kept aside in Money for it. */
    envelopeId: integer('envelope_id').references(() => envelopes.id, { onDelete: 'set null' }),
  },
  (t) => [
    index('thing_history_thing_idx').on(t.thingId, t.day),
    check('thing_history_name_ck', sql`length(trim(${t.name})) > 0`),
    check('thing_history_cost_ck', sql`${t.cost} >= 0`),
  ],
);

/** The few people and places a home depends on. Never a copy of the phone's contacts. */
export const contacts = sqliteTable(
  'contacts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    group: text('group', { enum: CONTACT_GROUPS }).notNull(),
    name: text('name').notNull(),
    /** What they do or who they are, such as "Plumber" or "Aunt". */
    role: text('role').notNull().default(''),
    address: text('address').notNull().default(''),
    mapLink: text('map_link'),
    note: text('note').notNull().default(''),
    /** A small picture in base64. */
    photo: text('photo'),
    /** Has a window in the family house. `you` is the owner of the phone. */
    family: text('family', { enum: ['you', 'kin'] }),
    /** From the word chosen when they were added, never asked. Only for finding words. */
    gender: text('gender', { enum: ['m', 'f'] }),
    /** What you call them, such as "Nanna". */
    calls: text('calls').notNull().default(''),
    passed: integer('passed', { mode: 'boolean' }).notNull().default(false),
    passedYear: integer('passed_year'),
    createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
  },
  (t) => [
    check('contacts_name_ck', sql`length(trim(${t.name})) > 0`),
    check('contacts_link_ck', sql`${t.mapLink} is null or ${t.mapLink} like 'https://%'`),
  ],
);

export const contactPhones = sqliteTable(
  'contact_phones',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    contactId: integer('contact_id')
      .notNull()
      .references(() => contacts.id, { onDelete: 'cascade' }),
    /** Such as "Mobile" or "Clinic". */
    label: text('label').notNull(),
    number: text('number').notNull(),
    /** Whether to offer a chat. Nilayam can't look it up. */
    whatsapp: integer('whatsapp', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [
    index('contact_phones_contact_idx').on(t.contactId),
    check('contact_phones_number_ck', sql`length(trim(${t.number})) > 0`),
  ],
);

/** Who looks after what. */
export const contactThings = sqliteTable(
  'contact_things',
  {
    contactId: integer('contact_id')
      .notNull()
      .references(() => contacts.id, { onDelete: 'cascade' }),
    thingId: integer('thing_id')
      .notNull()
      .references(() => things.id, { onDelete: 'cascade' }),
  },
  (t) => [
    primaryKey({ columns: [t.contactId, t.thingId] }),
    index('contact_things_thing_idx').on(t.thingId),
  ],
);

export const contactIssues = sqliteTable(
  'contact_issues',
  {
    contactId: integer('contact_id')
      .notNull()
      .references(() => contacts.id, { onDelete: 'cascade' }),
    issueId: integer('issue_id')
      .notNull()
      .references(() => healthIssues.id, { onDelete: 'cascade' }),
  },
  (t) => [
    primaryKey({ columns: [t.contactId, t.issueId] }),
    index('contact_issues_issue_idx').on(t.issueId),
  ],
);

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
    /** Whose day it is, to call them from here. */
    contactId: integer('contact_id').references(() => contacts.id, { onDelete: 'set null' }),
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
    /** What it is for, if it is for one of the things. */
    thingId: integer('thing_id').references(() => things.id, { onDelete: 'set null' }),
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
