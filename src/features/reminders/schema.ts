import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** Alarms put off for a few minutes, by the alarm's id. */
export const snoozes = sqliteTable('snoozes', {
  id: text('id').primaryKey(),
  until: integer('until').notNull(),
});
