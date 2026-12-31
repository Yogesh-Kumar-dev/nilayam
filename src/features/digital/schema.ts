import { sql } from 'drizzle-orm';
import { check, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { LOGIN_KINDS, MAX_MINUTES, MIN_MINUTES } from './constants';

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
    /** Covers the app when its time is up, instead of only saying so. */
    cover: integer('cover', { mode: 'boolean' }).notNull().default(false),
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

/** Saved passwords. The whole database is encrypted, so these are too. */
export const logins = sqliteTable(
  'logins',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    kind: text('kind', { enum: LOGIN_KINDS }).notNull(),
    /** The app or website. */
    name: text('name').notNull(),
    username: text('username').notNull().default(''),
    password: text('password').notNull(),
    note: text('note').notNull().default(''),
    /** When the password itself last changed, in milliseconds. */
    changedAt: integer('changed_at').notNull(),
    createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
  },
  (t) => [
    check('logins_name_ck', sql`length(trim(${t.name})) > 0`),
    check('logins_password_ck', sql`length(${t.password}) > 0`),
  ],
);
