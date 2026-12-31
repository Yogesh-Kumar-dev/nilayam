import { sql } from 'drizzle-orm';
import { check, index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { contacts } from '@/features/household/schema';

import { HELPER_ROLES, LINK_KINDS, NOTE_KINDS, SITES } from './constants';

const contactId = () =>
  integer('contact_id')
    .notNull()
    .references(() => contacts.id, { onDelete: 'cascade' });

/**
 * Who belongs to whom. In a `parent` link, `a` is the parent of `b`. The other two go
 * both ways. `sibling` is only for those whose parents aren't in the house.
 */
export const familyLinks = sqliteTable(
  'family_links',
  {
    a: integer('a')
      .notNull()
      .references(() => contacts.id, { onDelete: 'cascade' }),
    b: integer('b')
      .notNull()
      .references(() => contacts.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: LINK_KINDS }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.a, t.b, t.kind] }),
    index('family_links_b_idx').on(t.b),
    check('family_links_self_ck', sql`${t.a} <> ${t.b}`),
  ],
);

/** Something noticed about someone: an interest, a size, a gift idea and so on. */
export const personNotes = sqliteTable(
  'person_notes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    contactId: contactId(),
    kind: text('kind', { enum: NOTE_KINDS }).notNull(),
    /** What it is the size of, or which favourite. */
    label: text('label').notNull().default(''),
    title: text('title').notNull(),
    detail: text('detail').notNull().default(''),
    /** Since when, when it was measured, or when it happened. */
    day: text('day'),
    /** When someone last said it is still so. */
    checkedOn: text('checked_on').notNull(),
    /** No longer loved, or already given. */
    endedOn: text('ended_on'),
    /** A gift for the birthday, not for any time. */
    forBirthday: integer('for_birthday', { mode: 'boolean' }).notNull().default(false),
    thumb: text('thumb'),
  },
  (t) => [
    index('person_notes_contact_idx').on(t.contactId, t.kind),
    check('person_notes_title_ck', sql`length(trim(${t.title})) > 0`),
  ],
);

/** The whole photo of a moment, kept apart so that lists never load it. */
export const notePhotos = sqliteTable('note_photos', {
  noteId: integer('note_id')
    .primaryKey()
    .references(() => personNotes.id, { onDelete: 'cascade' }),
  data: text('data').notNull(),
});

/** School is on the page. The rest stays behind the lock, so never select it with the page. */
export const personDetails = sqliteTable('person_details', {
  contactId: integer('contact_id')
    .primaryKey()
    .references(() => contacts.id, { onDelete: 'cascade' }),
  school: text('school').notNull().default(''),
  className: text('class_name').notNull().default(''),
  house: text('house').notNull().default(''),
  allergies: text('allergies').notNull().default(''),
  reaction: text('reaction').notNull().default(''),
  blood: text('blood').notNull().default(''),
  hospital: text('hospital').notNull().default(''),
});

/** Their doctor or teacher, who is a contact too. */
export const personHelpers = sqliteTable(
  'person_helpers',
  {
    contactId: contactId(),
    helperId: integer('helper_id')
      .notNull()
      .references(() => contacts.id, { onDelete: 'cascade' }),
    role: text('role', { enum: HELPER_ROLES }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.contactId, t.helperId, t.role] }),
    index('person_helpers_helper_idx').on(t.helperId),
  ],
);

/** Where to find someone online. A name or a link, exactly as it was typed. */
export const contactSocials = sqliteTable(
  'contact_socials',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    contactId: contactId(),
    site: text('site', { enum: SITES }).notNull(),
    handle: text('handle').notNull(),
  },
  (t) => [
    index('contact_socials_contact_idx').on(t.contactId),
    check('contact_socials_handle_ck', sql`length(trim(${t.handle})) > 0`),
  ],
);
