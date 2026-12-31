import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { healthIssues } from '@/features/health/schema';
import { thingDues, things } from '@/features/household/schema';

/**
 * A photographed paper. It belongs to a thing or a health issue, or to neither: those
 * are the person's own, such as a passport, and stay behind the lock.
 */
export const papers = sqliteTable(
  'papers',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    thingId: integer('thing_id').references(() => things.id, {
      onDelete: 'cascade',
    }),
    issueId: integer('issue_id').references(() => healthIssues.id, {
      onDelete: 'cascade',
    }),
    /** Ends together with this, such as the insurance it is for. */
    dueId: integer('due_id').references(() => thingDues.id, {
      onDelete: 'set null',
    }),
    /** For the person's own, which have no due to follow. */
    endsOn: text('ends_on'),
    createdAt: integer('created_at')
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    index('papers_thing_idx').on(t.thingId),
    index('papers_issue_idx').on(t.issueId),
    index('papers_due_idx').on(t.dueId),
    check('papers_name_ck', sql`length(trim(${t.name})) > 0`),
    check('papers_owner_ck', sql`${t.thingId} is null or ${t.issueId} is null`),
  ],
);

/** JPEGs in base64, so they are encrypted and backed up with everything else. */
export const paperPages = sqliteTable(
  'paper_pages',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    paperId: integer('paper_id')
      .notNull()
      .references(() => papers.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    thumb: text('thumb').notNull(),
    data: text('data').notNull(),
  },
  (t) => [index('paper_pages_paper_idx').on(t.paperId, t.position)],
);
