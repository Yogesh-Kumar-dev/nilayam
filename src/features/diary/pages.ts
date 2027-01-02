import { and, desc, eq, gte, lte } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';
import { daysBetween } from '@/shared/lib/dates';
import { fold } from '@/shared/lib/fold';
import type { Page } from '@/shared/papers/types';

import { getFacts, type Fact } from './facts';
import { diaryPages, diaryPhotos } from './schema';

export type Written = typeof diaryPages.$inferSelect;

export const getPage = (db: SyncDb, day: string) =>
  db.select().from(diaryPages).where(eq(diaryPages.day, day)).get();
export const getPhoto = (db: SyncDb, day: string) =>
  db.select({ data: diaryPhotos.data }).from(diaryPhotos).where(eq(diaryPhotos.day, day)).get()
    ?.data;

/** The days something is written on, latest first. */
export const getWritten = (db: SyncDb, from: string, to: string): Written[] =>
  db
    .select()
    .from(diaryPages)
    .where(and(gte(diaryPages.day, from), lte(diaryPages.day, to)))
    .orderBy(desc(diaryPages.day))
    .all();

/** A page with nothing on it is an empty day, so its row goes. */
const dropIfEmpty = (db: SyncDb, day: string) =>
  db
    .delete(diaryPages)
    .where(and(eq(diaryPages.day, day), eq(diaryPages.words, '')))
    .run();

export function saveWords(db: SyncDb, day: string, text: string) {
  const words = text.trim() ? text : '';
  const page = getPage(db, day);
  if ((page?.words ?? '') === words) return;
  db.insert(diaryPages)
    .values({ day, words })
    .onConflictDoUpdate({ target: diaryPages.day, set: { words } })
    .run();
  if (!words && !page?.thumb) dropIfEmpty(db, day);
}

export function savePhoto(db: SyncDb, day: string, photo: Page | null) {
  db.transaction((tx) => {
    const thumb = photo?.thumb ?? null;
    tx.insert(diaryPages)
      .values({ day, thumb })
      .onConflictDoUpdate({ target: diaryPages.day, set: { thumb } })
      .run();
    tx.delete(diaryPhotos).where(eq(diaryPhotos.day, day)).run();
    if (photo) tx.insert(diaryPhotos).values({ day, data: photo.data }).run();
    else dropIfEmpty(tx, day);
  });
}

// ----------------------------------------------------- When did that happen?

/** Long enough ago to be before anything Nilayam knows. */
const START = '2000-01-01';

/** One thing that happened, with its words ready to search. */
export type Entry = Pick<Fact, 'key' | 'day' | 'what' | 'line'> & {
  kind: Fact['kind'] | 'written';
  words: string;
  /** Its sentences or things, to show only the ones that were looked for. */
  parts: string[];
};

export function getEverything(db: SyncDb, today: string): Entry[] {
  const written = getWritten(db, START, today)
    .filter((p) => p.words)
    .map(({ day, words }): Entry => ({
      key: `written:${day}`,
      day,
      kind: 'written',
      what: words.trim().replace(/\s+/g, ' '),
      line: 'You wrote this',
      words: fold(words),
      parts: words.split(/(?<=[.!?।])\s+|\n+/).map((p) => p.trim()),
    }));
  const known = getFacts(db, START, today, today).map(({ also, each = [], ...fact }): Entry => ({
    ...fact,
    words: fold([fact.what, also, ...each].join(' ')),
    parts: each,
  }));
  return [...written, ...known].sort((a, b) => b.day.localeCompare(a.day));
}

/** Shorter than this, the middle of a word matches too much. */
const ENOUGH = 4;

/** Every time it happened, latest first. All the words typed have to be there. */
export function findEntries(all: readonly Entry[], query: string): Entry[] {
  const typed = fold(query).split(' ').filter(Boolean);
  if (typed.length === 0) return [];
  const has = (words: string, t: string) =>
    ` ${words}`.includes(` ${t}`) || (t.length >= ENOUGH && words.includes(t));
  return all
    .filter(({ words }) => typed.every((t) => has(words, t)))
    .map((entry) => {
      const found = entry.parts.filter((p) => typed.some((t) => has(fold(p), t)));
      if (found.length === 0) return entry;
      return { ...entry, what: found.join(entry.kind === 'written' ? ' ' : ', ') };
    });
}

const MOST_IDEAS = 4;
/** What to look for, from what was done at home lately. */
export const getIdeas = (all: readonly Entry[]): string[] =>
  [
    ...new Set(all.filter((e) => e.kind === 'chore' || e.kind === 'thing').map((e) => e.what)),
  ].slice(0, MOST_IDEAS);

/** "Today", "22 days ago", "5 months ago" or "2 years ago" */
export function longAgo(day: string, today: string): string {
  const days = daysBetween(day, today);
  if (days < 1) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 60) return `${days} days ago`;
  const months = Math.round(days / 30.4);
  return months < 24 ? `${months} months ago` : `${Math.floor(days / 365.25)} years ago`;
}
