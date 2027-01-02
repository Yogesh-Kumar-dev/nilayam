import { and, asc, desc, eq } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';
import { dayKey, daysBetween, formatMonth, sameDayMonths } from '@/shared/lib/dates';

import { willRenew } from './catalogue';
import { choreLogs, chores, thingDetails, thingDues, thingHistory, things } from './schema';

export { willRenew };

export type Thing = typeof things.$inferSelect;
export type ThingInput = Pick<Thing, 'kind' | 'picture' | 'name' | 'insideId'>;
export type Detail = { label: string; value: string };
export type Due = typeof thingDues.$inferSelect;
export type DueInput = Omit<Due, 'id' | 'thingId'>;
export type Entry = typeof thingHistory.$inferSelect;
export type EntryInput = Omit<Entry, 'id' | 'thingId' | 'envelopeId'> &
  Partial<Pick<Entry, 'envelopeId'>>;

/** Red from here on, so there is still time to act. */
const SOON = 14;

export const getThings = (db: SyncDb) =>
  db.select().from(things).orderBy(asc(things.name), asc(things.id)).all();
export const getThing = (db: SyncDb, id: number) =>
  db.select().from(things).where(eq(things.id, id)).get();
export const getDetails = (db: SyncDb, id: number) =>
  db.select().from(thingDetails).where(eq(thingDetails.thingId, id)).orderBy(asc(thingDetails.id)).all();
export const getDues = (db: SyncDb, id: number) =>
  db.select().from(thingDues).where(eq(thingDues.thingId, id)).orderBy(asc(thingDues.endsOn)).all();
export const getDue = (db: SyncDb, id: number) =>
  db.select().from(thingDues).where(eq(thingDues.id, id)).get();
export const getInside = (db: SyncDb, id: number) =>
  getThings(db).filter((t) => t.insideId === id);

/** Everything due for any thing, with the thing's name. */
export const getAllDues = (db: SyncDb): (Due & { thing: string })[] =>
  db
    .select()
    .from(thingDues)
    .innerJoin(things, eq(things.id, thingDues.thingId))
    .all()
    .map((row) => ({ ...row.thing_dues, thing: row.things.name }));

/** What needs attention first. A warranty that has ended needs none. */
export const nextOf = (dues: readonly Due[], today: string): Due | undefined =>
  dues
    .filter((d) => willRenew(d.name) || d.endsOn >= today)
    .sort((a, b) => a.endsOn.localeCompare(b.endsOn))[0];

export type ThingCard = Thing & { next: Due | undefined; home: string | undefined };

/** Every thing, with the soonest due first and those with nothing due last. */
export function getCards(db: SyncDb, today: string): ThingCard[] {
  const all = getThings(db);
  const dues = db.select().from(thingDues).all();
  return all
    .map((thing) => ({
      ...thing,
      next: nextOf(dues.filter((d) => d.thingId === thing.id), today),
      home: all.find((t) => t.id === thing.insideId)?.name,
    }))
    .sort((a, b) => (a.next?.endsOn ?? '9999').localeCompare(b.next?.endsOn ?? '9999'));
}

export const isSoon = (due: Pick<Due, 'name' | 'endsOn'>, today: string) =>
  willRenew(due.name) && daysBetween(today, due.endsOn) <= SOON;

/** "in 12 days", "in 3 weeks", "in April", "in 2028", "today" or "3 days late" */
export function whenDue({ name, endsOn }: Pick<Due, 'name' | 'endsOn'>, today: string): string {
  const days = daysBetween(today, endsOn);
  if (days < 0) {
    if (!willRenew(name)) return 'ended';
    return days === -1 ? '1 day late' : `${-days} days late`;
  }
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days <= 20) return `in ${days} days`;
  if (days < 60) return `in ${Math.round(days / 7)} weeks`;
  // Within a year a month's name can only mean one thing.
  return days < 330 ? `in ${formatMonth(endsOn).split(' ')[0]}` : `in ${endsOn.slice(0, 4)}`;
}

/** "Insurance in 12 days" or "Warranty ends in 2028" */
export const describeDue = (due: Pick<Due, 'name' | 'endsOn'>, today: string) => {
  const ends = !willRenew(due.name) && due.endsOn >= today;
  return `${due.name} ${ends ? 'ends ' : ''}${whenDue(due, today)}`;
};

const tidyDetails = (details: readonly Detail[]) =>
  details
    .map(({ label, value }) => ({ label: label.trim(), value: value.trim() }))
    .filter(({ label, value }) => label && value);

/** Saves a thing with its details, and what is due when it is new. Returns its id. */
export function saveThing(
  db: SyncDb,
  input: ThingInput,
  details: readonly Detail[],
  dues: readonly DueInput[],
  id?: number,
): number {
  return db.transaction((tx) => {
    const values = { ...input, name: input.name.trim() };
    let thingId = id;
    if (thingId === undefined) {
      thingId = tx.insert(things).values(values).returning({ id: things.id }).get().id;
    } else {
      tx.update(things).set(values).where(eq(things.id, thingId)).run();
      tx.delete(thingDetails).where(eq(thingDetails.thingId, thingId)).run();
    }
    for (const detail of tidyDetails(details)) {
      tx.insert(thingDetails).values({ ...detail, thingId }).run();
    }
    for (const due of dues) tx.insert(thingDues).values({ ...due, thingId }).run();
    return thingId;
  });
}

/** Its chores and anything kept in it stay. */
export const deleteThing = (db: SyncDb, id: number) =>
  db.delete(things).where(eq(things.id, id)).run();

export function saveDue(db: SyncDb, thingId: number, input: DueInput, id?: number) {
  const values = { ...input, name: input.name.trim(), note: input.note.trim() };
  if (id === undefined) db.insert(thingDues).values({ ...values, thingId }).run();
  else db.update(thingDues).set(values).where(eq(thingDues.id, id)).run();
}
export const deleteDue = (db: SyncDb, id: number) =>
  db.delete(thingDues).where(eq(thingDues.id, id)).run();

/**
 * When it is next due after being dealt with. Counted from the last date, so paying
 * early loses nothing. Long overdue, it is counted from the day it was done.
 */
export function nextDueDate(endsOn: string, everyMonths: number, doneOn: string): string {
  const next = sameDayMonths(endsOn, everyMonths);
  return next > doneOn ? next : sameDayMonths(doneOn, everyMonths);
}

/** Puts it in the history and moves it to its next date, or takes it off if there is none. */
export function finishDue(db: SyncDb, due: Due, entry: EntryInput, next: string | null) {
  db.transaction((tx) => {
    addEntry(tx, due.thingId, entry);
    if (next) tx.update(thingDues).set({ endsOn: next }).where(eq(thingDues.id, due.id)).run();
    else tx.delete(thingDues).where(eq(thingDues.id, due.id)).run();
  });
}

const tidyEntry = (entry: EntryInput) => ({
  ...entry,
  name: entry.name.trim(),
  note: entry.note.trim(),
});
export const addEntry = (db: SyncDb, thingId: number, entry: EntryInput) =>
  db.insert(thingHistory).values({ ...tidyEntry(entry), thingId }).run();
export const changeEntry = (db: SyncDb, id: number, entry: EntryInput) =>
  db.update(thingHistory).set(tidyEntry(entry)).where(eq(thingHistory.id, id)).run();
export const deleteEntry = (db: SyncDb, id: number) =>
  db.delete(thingHistory).where(eq(thingHistory.id, id)).run();
export const getEntry = (db: SyncDb, id: number) =>
  db.select().from(thingHistory).where(eq(thingHistory.id, id)).get();

/** One line of a thing's past. Chores have no id here, since they are changed in Chores. */
export type Past = { id: number | null; key: string; name: string; day: string; cost: number | null; note: string };

/** What was done for it, chores included, latest first. */
export function getPast(db: SyncDb, thingId: number): Past[] {
  const entries = db
    .select()
    .from(thingHistory)
    .where(eq(thingHistory.thingId, thingId))
    .orderBy(desc(thingHistory.day), desc(thingHistory.id))
    .all()
    .map((e): Past => ({ ...e, key: `entry:${e.id}` }));
  const done = db
    .select({ id: chores.id, name: chores.name, day: choreLogs.day, at: choreLogs.finishedAt })
    .from(choreLogs)
    .innerJoin(chores, eq(chores.id, choreLogs.choreId))
    .where(and(eq(chores.thingId, thingId), eq(choreLogs.outcome, 'done')))
    .all()
    .map(({ id, name, day, at }): Past => ({
      id: null,
      key: `chore:${id}:${day}`,
      name,
      day: at ? dayKey(new Date(at)) : day,
      cost: null,
      note: '',
    }));
  return [...entries, ...done].sort((a, b) => b.day.localeCompare(a.day));
}

