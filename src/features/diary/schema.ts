import { sql } from 'drizzle-orm';
import { check, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** What someone wrote about a day at home. A day without words or a photo has no row. */
export const diaryPages = sqliteTable(
  'diary_pages',
  {
    /** As YYYY-MM-DD in local time. */
    day: text('day').primaryKey(),
    words: text('words').notNull().default(''),
    /** A small copy of the photo. */
    thumb: text('thumb'),
  },
  (t) => [check('diary_pages_day_ck', sql`length(${t.day}) = 10`)],
);

/** The whole photo, kept apart so that lists never load it. */
export const diaryPhotos = sqliteTable('diary_photos', {
  day: text('day')
    .primaryKey()
    .references(() => diaryPages.day, { onDelete: 'cascade' }),
  data: text('data').notNull(),
});
