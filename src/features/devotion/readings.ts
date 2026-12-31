import { and, asc, count, eq, lt, notInArray } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';
import { addDays, hasDay, weekdayOf } from '@/shared/lib/dates';
import type { Page } from '@/shared/papers/types';

import { SHORT, type Part } from './constants';
import { readingLogs, readingPages, readings } from './schema';

type Row = typeof readings.$inferSelect;
export type Reading = Row & {
  pages: number;
  /** For the day it was asked about. */
  count: number;
  litAt: number | null;
};
export type ReadingInput = Omit<Row, 'id' | 'page' | 'createdAt'>;
/** One already saved, which is never loaded whole, or a new one. */
export type FormPage = { id: number; thumb: string } | Page;

export function getReadings(db: SyncDb, day: string): Reading[] {
  const logs = db.select().from(readingLogs).where(eq(readingLogs.day, day)).all();
  const pages = db
    .select({ id: readingPages.readingId, n: count() })
    .from(readingPages)
    .groupBy(readingPages.readingId)
    .all();
  return db
    .select()
    .from(readings)
    .orderBy(asc(readings.id))
    .all()
    .map((r) => {
      const log = logs.find((l) => l.readingId === r.id);
      return {
        ...r,
        pages: pages.find((p) => p.id === r.id)?.n ?? 0,
        count: log?.count ?? 0,
        litAt: log?.litAt ?? null,
      };
    });
}
export const getReading = (db: SyncDb, id: number, day: string) =>
  getReadings(db, day).find((r) => r.id === id);

export const isOn = (r: Pick<Row, 'daysMask'>, day: string) => hasDay(r.daysMask, weekdayOf(day));
/** Also one read on a day it isn't usually. */
export const isForToday = (r: Reading, day: string) => isOn(r, day) || r.litAt !== null;

/** Whether it is counted on beads, or read from a page. */
export const isCounted = (r: Pick<Reading, 'way' | 'words' | 'times'>) =>
  r.times > 1 && (r.way === 'heart' || (r.way === 'words' && r.words.length <= SHORT));

/** The next one still to read in the same part of the day. */
export function nextUp(all: readonly Reading[], current: Reading, day: string) {
  const left = all.filter(
    (r) => r.id !== current.id && r.part === current.part && isOn(r, day) && r.litAt === null,
  );
  return left.find((r) => r.id > current.id) ?? left[0];
}

export const getReadingPages = (db: SyncDb, readingId: number): { id: number; thumb: string }[] =>
  db
    .select({ id: readingPages.id, thumb: readingPages.thumb })
    .from(readingPages)
    .where(eq(readingPages.readingId, readingId))
    .orderBy(asc(readingPages.position))
    .all();
/** One at a time: a whole book would be too much to hold. */
export const getReadingPage = (db: SyncDb, readingId: number, position: number) =>
  db
    .select({ data: readingPages.data })
    .from(readingPages)
    .where(and(eq(readingPages.readingId, readingId), eq(readingPages.position, position)))
    .get()?.data;

export function saveReading(
  db: SyncDb,
  input: ReadingInput,
  pages: readonly FormPage[],
  id?: number,
): number {
  const values = {
    ...input,
    name: input.name.trim(),
    words: input.way === 'words' ? input.words.trim() : '',
    otherWords: input.way === 'words' ? input.otherWords.trim() : '',
  };
  const kept = input.way === 'pages' ? pages : [];
  return db.transaction((tx) => {
    let readingId = id;
    if (readingId === undefined) {
      readingId = tx.insert(readings).values(values).returning({ id: readings.id }).get().id;
    } else {
      tx.update(readings).set(values).where(eq(readings.id, readingId)).run();
      const ids = kept.flatMap((p) => ('id' in p ? [p.id] : []));
      tx.delete(readingPages)
        .where(and(eq(readingPages.readingId, readingId), notInArray(readingPages.id, ids)))
        .run();
    }
    kept.forEach((page, position) => {
      if ('id' in page) {
        tx.update(readingPages).set({ position }).where(eq(readingPages.id, page.id)).run();
      } else {
        const { thumb, data } = page;
        tx.insert(readingPages).values({ readingId, position, thumb, data }).run();
      }
    });
    // The page it was left on may be gone.
    if (id !== undefined) {
      const { page } = tx.select().from(readings).where(eq(readings.id, id)).get() ?? { page: 0 };
      if (page >= kept.length) setPage(tx, id, 0);
    }
    return readingId;
  });
}
export const deleteReading = (db: SyncDb, id: number) =>
  db.delete(readings).where(eq(readings.id, id)).run();

export const setPage = (db: SyncDb, id: number, page: number) =>
  db.update(readings).set({ page }).where(eq(readings.id, id)).run();

function log(
  db: SyncDb,
  readingId: number,
  day: string,
  set: { count?: number; litAt?: number | null },
) {
  db.delete(readingLogs)
    .where(lt(readingLogs.day, addDays(day, -1)))
    .run();
  db.insert(readingLogs)
    .values({ readingId, day, ...set })
    .onConflictDoUpdate({ target: [readingLogs.readingId, readingLogs.day], set })
    .run();
}
export const setCount = (db: SyncDb, id: number, day: string, n: number) =>
  log(db, id, day, { count: n });
export const lightLamp = (db: SyncDb, id: number, day: string, at: number) =>
  log(db, id, day, { litAt: at });
export const putOut = (db: SyncDb, id: number, day: string) =>
  log(db, id, day, { litAt: null, count: 0 });

/** A few words about it for a list. */
export function describeReading(r: Reading): string {
  const often = r.times > 1 ? `${r.times} times` : '';
  if (r.way === 'pages') {
    const book = `From your book, ${r.pages} ${r.pages === 1 ? 'page' : 'pages'}`;
    return often ? `${book}, ${often}` : book;
  }
  return often || (r.way === 'heart' ? 'By heart' : r.words.split('\n')[0]);
}
export const partOf = (all: readonly Reading[], part: Part) => all.filter((r) => r.part === part);
