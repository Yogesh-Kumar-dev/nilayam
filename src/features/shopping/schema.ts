import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

import { medicines } from '@/features/health/schema';
import { MONEY_KINDS } from '@/features/money/constants';
import { expenses } from '@/features/money/schema';

import { NOTE_STATES } from './constants';

/** One paper note. It is written, taken out, unpacked at home and then kept. */
export const shoppingNotes = sqliteTable(
  'shopping_notes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** Such as "Monthly groceries". Often empty, as on paper. */
    name: text('name').notNull().default(''),
    state: text('state', { enum: NOTE_STATES }).notNull().default('waiting'),
    /** The day it was written, and then the day it was taken out. */
    datedOn: text('dated_on').notNull().default(''),
    /** Which one of that day it is. Only the second and later say so. */
    dayNumber: integer('day_number').notNull().default(1),
    /** The app it was ordered in, for one nobody went out with. */
    app: text('app'),
    /** The day it was finished. */
    doneOn: text('done_on'),
    createdAt: integer('created_at')
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    // Nobody is in two places, so only one note can be out.
    uniqueIndex('shopping_notes_one_out')
      .on(t.state)
      .where(sql`${t.state} = 'out'`),
  ],
);

export const shoppingItems = sqliteTable(
  'shopping_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    noteId: integer('note_id')
      .notNull()
      .references(() => shoppingNotes.id, { onDelete: 'cascade' }),
    /** As it was written, with how much: "Rice, 10 kg". */
    name: text('name').notNull(),
    /** Crossed off: in the bag, or ordered. */
    got: integer('got', { mode: 'boolean' }).notNull().default(false),
    /** Taken out of the bag, with or without a price. */
    unpacked: integer('unpacked', { mode: 'boolean' }).notNull().default(false),
    kind: text('kind', { enum: MONEY_KINDS }).notNull(),
    /** Several have the same one when they were on one bill. */
    expenseId: integer('expense_id').references(() => expenses.id, { onDelete: 'set null' }),
    /** Buying it adds to what is left of this medicine. */
    medicineId: integer('medicine_id').references(() => medicines.id, { onDelete: 'set null' }),
    /** The one it was carried over from, when that note came home without it. */
    fromId: integer('from_id'),
  },
  (t) => [index('shopping_items_note_idx').on(t.noteId)],
);
