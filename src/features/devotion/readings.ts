import { and, asc, count, desc, eq, notInArray, sql } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';
import { formatRupees } from '@/shared/lib/money';
import type { Page } from '@/shared/papers/types';

import { SHORT } from './constants';
import { readingLogs, readingPages, readings } from './schema';

type Row = Omit<typeof readings.$inferSelect, 'times' | 'part' | 'daysMask'>;
export type Reading = Row & {
  pages: number;
  /** How often it was read on the day it was asked about, and when last. */
  count: number;
  litAt: number | null;
  /** On every day together. */
  total: number;
};
export type ReadingInput = Omit<Row, 'id' | 'page' | 'createdAt'>;
/** One already saved, which is never loaded whole, or a new one. */
export type FormPage = { id: number; thumb: string } | Page;

/** Read once, back when only the lamp said so. */
const timesRead = sql<number>`max(${readingLogs.count}, ${readingLogs.litAt} is not null)`;

export function getReadings(db: SyncDb, day: string): Reading[] {
  const logs = db
    .select({ id: readingLogs.readingId, n: timesRead, litAt: readingLogs.litAt })
    .from(readingLogs)
    .where(eq(readingLogs.day, day))
    .all();
  const totals = db
    .select({ id: readingLogs.readingId, n: sql<number>`sum(${timesRead})` })
    .from(readingLogs)
    .groupBy(readingLogs.readingId)
    .all();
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
      const log = logs.find((l) => l.id === r.id);
      return {
        ...r,
        pages: pages.find((p) => p.id === r.id)?.n ?? 0,
        count: log?.n ?? 0,
        litAt: log?.litAt ?? null,
        total: totals.find((t) => t.id === r.id)?.n ?? 0,
      };
    });
}
export const getReading = (db: SyncDb, id: number, day: string) =>
  getReadings(db, day).find((r) => r.id === id);

/** Short enough to say over and over with a tap each time. Longer ones are read to the end. */
export const isCounted = (r: Pick<Reading, 'way' | 'words'>) =>
  r.way === 'heart' || (r.way === 'words' && r.words.length <= SHORT);

/** The next one not read yet today, after this one and then from the top. */
export function nextUp(all: readonly Reading[], current: Reading) {
  const left = all.filter((r) => r.id !== current.id && r.count === 0);
  return left.find((r) => r.id > current.id) ?? left[0];
}

export type DayRead = { day: string; count: number };
/** The days it was read, latest first. */
export const getDaysRead = (db: SyncDb, readingId: number, most = 30): DayRead[] =>
  db
    .select({ day: readingLogs.day, count: timesRead })
    .from(readingLogs)
    .where(eq(readingLogs.readingId, readingId))
    .orderBy(desc(readingLogs.day))
    .limit(most)
    .all()
    .filter((d) => d.count > 0);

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

/**
 * The only way the count changes, and it only goes up. Nothing takes one back or sets it,
 * so it is always what was really read.
 */
export function addReads(db: SyncDb, readingId: number, day: string, times: number, at: number) {
  if (times < 1) return;
  db.insert(readingLogs)
    .values({ readingId, day, count: times, litAt: at })
    .onConflictDoUpdate({
      target: [readingLogs.readingId, readingLogs.day],
      set: { count: sql`${timesRead} + ${times}`, litAt: at },
    })
    .run();
}

/** "12,500", grouped the Indian way like money. */
export const formatCount = (n: number) => formatRupees(n * 100).slice(1);
const times = (n: number) => `${formatCount(n)} ${n === 1 ? 'time' : 'times'}`;

/** "3 times today, 128 total". Empty until it has been read. */
export function describeCount({ count: today, total }: Pick<Reading, 'count' | 'total'>): string {
  if (total === 0) return '';
  if (today === 0) return `${times(total)} total`;
  return today === total ? `${times(today)} today` : `${times(today)} today, ${formatCount(total)} total`;
}

/** A few words about it for a list. */
export const describeReading = (r: Reading): string =>
  r.way === 'pages'
    ? `From your book, ${r.pages} ${r.pages === 1 ? 'page' : 'pages'}`
    : r.way === 'heart'
      ? 'By heart'
      : r.words.split('\n')[0];
