import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';

import { contacts, specialDates } from '@/features/household/schema';
import type { SyncDb } from '@/shared/db/types';
import { addDays, daysBetween } from '@/shared/lib/dates';
import type { Page } from '@/shared/papers/types';

import type { NoteKind } from './constants';
import { notePhotos, personNotes } from './schema';

export type Note = typeof personNotes.$inferSelect;
export type NoteInput = Pick<Note, 'kind' | 'label' | 'title' | 'detail' | 'day' | 'forBirthday'>;

/** Everything noted about someone, without the whole photos. */
export const getNotes = (db: SyncDb, contactId: number): Note[] =>
  db
    .select()
    .from(personNotes)
    .where(eq(personNotes.contactId, contactId))
    .orderBy(desc(personNotes.day), asc(personNotes.id))
    .all();
export const getNote = (db: SyncDb, id: number) =>
  db.select().from(personNotes).where(eq(personNotes.id, id)).get();
export const getNotePhoto = (db: SyncDb, id: number) =>
  db.select({ data: notePhotos.data }).from(notePhotos).where(eq(notePhotos.noteId, id)).get()
    ?.data;

export const isNow = (n: Note) => n.endedOn === null;
export const ofKind = (notes: readonly Note[], kind: NoteKind) =>
  notes.filter((n) => n.kind === kind);

/** `photo` is left out when it hasn't changed, and null when it was taken away. */
export function saveNote(
  db: SyncDb,
  contactId: number,
  input: NoteInput,
  today: string,
  id?: number,
  photo?: Page | null,
): number {
  const values = {
    ...input,
    title: input.title.trim(),
    label: input.label.trim(),
    detail: input.detail.trim(),
    checkedOn: today,
    ...(photo !== undefined && { thumb: photo?.thumb ?? null }),
  };
  return db.transaction((tx) => {
    let noteId = id;
    if (noteId === undefined) {
      noteId = tx
        .insert(personNotes)
        .values({ contactId, ...values })
        .returning({ id: personNotes.id })
        .get().id;
    } else tx.update(personNotes).set(values).where(eq(personNotes.id, noteId)).run();
    if (photo !== undefined) {
      tx.delete(notePhotos).where(eq(notePhotos.noteId, noteId)).run();
      if (photo) tx.insert(notePhotos).values({ noteId, data: photo.data }).run();
    }
    return noteId;
  });
}
export const deleteNote = (db: SyncDb, id: number) =>
  db.delete(personNotes).where(eq(personNotes.id, id)).run();

/** No longer loved, or given. Null brings it back. */
export const endNote = (db: SyncDb, id: number, on: string | null) =>
  db.update(personNotes).set({ endedOn: on }).where(eq(personNotes.id, id)).run();
/** Still so, as of today. */
export const checkNote = (db: SyncDb, id: number, today: string) =>
  db.update(personNotes).set({ checkedOn: today }).where(eq(personNotes.id, id)).run();

const ASK_AFTER = 90;
/** The interest to ask about: the one nobody has mentioned for longest. */
export const toAsk = (notes: readonly Note[], today: string) =>
  ofKind(notes, 'into')
    .filter((n) => isNow(n) && n.checkedOn <= addDays(today, -ASK_AFTER))
    .sort((a, b) => a.checkedOn.localeCompare(b.checkedOn))[0];

const GROWN = 18;
const GROWS_AFTER = 120;
/** Sizes a child may have grown out of. */
export function tooSmall(notes: readonly Note[], bornIn: number | null, today: string): Note[] {
  if (bornIn === null || Number(today.slice(0, 4)) - bornIn >= GROWN) return [];
  return ofKind(notes, 'size').filter(
    (n) => n.day !== null && daysBetween(n.day, today) > GROWS_AFTER,
  );
}

/** "3 months ago" */
export function ago(day: string, today: string): string {
  const days = daysBetween(day, today);
  if (days < 1) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 45) return `${days} days ago`;
  const months = Math.round(days / 30.4);
  if (months < 24) return `${months} months ago`;
  return `${Math.floor(days / 365.25)} years ago`;
}

/** Everyone with something in mind for their next birthday. */
export const getBirthdayGifts = (db: SyncDb) =>
  db
    .select({
      contactId: contacts.id,
      name: contacts.name,
      month: specialDates.month,
      day: specialDates.day,
      count: sql<number>`count(distinct ${personNotes.id})`,
    })
    .from(personNotes)
    .innerJoin(contacts, eq(contacts.id, personNotes.contactId))
    .innerJoin(
      specialDates,
      and(eq(specialDates.contactId, contacts.id), eq(specialDates.kind, 'birthday')),
    )
    .where(
      and(
        eq(personNotes.kind, 'gift'),
        eq(personNotes.forBirthday, true),
        isNull(personNotes.endedOn),
        eq(contacts.passed, false),
      ),
    )
    .groupBy(contacts.id)
    .all();
