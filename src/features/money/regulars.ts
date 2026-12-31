import { and, asc, eq, gte } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';
import { addDays, formatDays, hasDay, weekdayOf } from '@/shared/lib/dates';
import { describeRepeat, nextAfter } from '@/shared/lib/repeat';

import { regularDays, regularPrices, regulars } from './schema';

type Row = typeof regulars.$inferSelect;
type Price = { startsOn: string; amount: number };
type Different = { day: string; skipped: boolean; amount: number | null };
export type Regular = Row & { prices: Price[]; different: Different[] };
export type RegularInput = Pick<
  Row,
  'name' | 'kind' | 'startsOn' | 'unit' | 'every' | 'daysMask' | 'fixed'
> & { amount: number };

export function getRegulars(db: SyncDb): Regular[] {
  const prices = db.select().from(regularPrices).orderBy(asc(regularPrices.startsOn)).all();
  const days = db.select().from(regularDays).all();
  return db
    .select()
    .from(regulars)
    .orderBy(asc(regulars.name), asc(regulars.id))
    .all()
    .map((r) => ({
      ...r,
      prices: prices.filter((p) => p.regularId === r.id),
      different: days.filter((d) => d.regularId === r.id),
    }));
}
export const getRegular = (db: SyncDb, id: number) => getRegulars(db).find((r) => r.id === id);

/** What it cost on a day. Before its first price, that price. */
export const priceOn = ({ prices }: Regular, day: string) =>
  (prices.filter((p) => p.startsOn <= day).at(-1) ?? prices[0])?.amount ?? 0;

/** For a bill that changes: what it was the last time, or else the first guess. */
function guessFor(regular: Regular, day: string): number {
  const last = regular.different
    .filter((d) => d.amount !== null && d.day < day)
    .sort((a, b) => a.day.localeCompare(b.day))
    .at(-1);
  return last?.amount ?? priceOn(regular, day);
}

export type RegularDay = {
  regular: Regular;
  day: string;
  amount: number;
  skipped: boolean;
  /** Still waiting to hear how much it was. */
  unknown: boolean;
};

/** Each day it comes round from one day to another, both included. */
export function daysOf(regular: Regular, from: string, to: string): RegularDay[] {
  const end = regular.endedOn !== null && regular.endedOn < to ? regular.endedOn : to;
  const found: RegularDay[] = [];
  for (
    let day = nextAfter(regular, addDays(from, -1));
    day !== null && day <= end;
    day = nextAfter(regular, day)
  ) {
    if (regular.unit === 'day' && !hasDay(regular.daysMask, weekdayOf(day))) continue;
    const other = regular.different.find((d) => d.day === day);
    found.push({
      regular,
      day,
      amount: other?.amount ?? (regular.fixed ? priceOn(regular, day) : guessFor(regular, day)),
      skipped: other?.skipped ?? false,
      unknown: !regular.fixed && other?.amount == null && !other?.skipped,
    });
  }
  return found;
}

export const describeRegular = (r: Pick<Row, 'unit' | 'every' | 'daysMask'>) =>
  r.unit === 'day' && r.every === 1
    ? formatDays(r.daysMask)
    : describeRepeat(r).replace(/^./, (l) => l.toUpperCase());

/** Changes keep the past: a new amount counts from today, or from its first day. */
export function saveRegular(
  db: SyncDb,
  { amount, ...input }: RegularInput,
  today: string,
  id?: number,
): number {
  const values = { ...input, name: input.name.trim() };
  return db.transaction((tx) => {
    if (id === undefined) {
      const regularId = tx.insert(regulars).values(values).returning({ id: regulars.id }).get().id;
      tx.insert(regularPrices).values({ regularId, startsOn: input.startsOn, amount }).run();
      return regularId;
    }
    const before = getRegular(tx, id);
    tx.update(regulars).set(values).where(eq(regulars.id, id)).run();
    if (before && priceOn(before, today) !== amount) {
      const startsOn = today > input.startsOn ? today : input.startsOn;
      tx.delete(regularPrices)
        .where(and(eq(regularPrices.regularId, id), gte(regularPrices.startsOn, startsOn)))
        .run();
      tx.insert(regularPrices).values({ regularId: id, startsOn, amount }).run();
    }
    return id;
  });
}

/** No more from today. What it has already cost stays. */
export const stopRegular = (db: SyncDb, id: number, today: string) =>
  db
    .update(regulars)
    .set({ endedOn: addDays(today, -1) })
    .where(eq(regulars.id, id))
    .run();
export const resumeRegular = (db: SyncDb, id: number) =>
  db.update(regulars).set({ endedOn: null }).where(eq(regulars.id, id)).run();
/** As if it had never been there. */
export const deleteRegular = (db: SyncDb, id: number) =>
  db.delete(regulars).where(eq(regulars.id, id)).run();

export function skipDay(db: SyncDb, regularId: number, day: string, skipped: boolean) {
  if (!skipped) {
    db.delete(regularDays)
      .where(and(eq(regularDays.regularId, regularId), eq(regularDays.day, day)))
      .run();
    return;
  }
  db.insert(regularDays)
    .values({ regularId, day, skipped: true, amount: null })
    .onConflictDoUpdate({
      target: [regularDays.regularId, regularDays.day],
      set: { skipped: true, amount: null },
    })
    .run();
}

/** Says how much a changing bill was. */
export const setAmount = (db: SyncDb, regularId: number, day: string, amount: number) =>
  db
    .insert(regularDays)
    .values({ regularId, day, skipped: false, amount })
    .onConflictDoUpdate({
      target: [regularDays.regularId, regularDays.day],
      set: { skipped: false, amount },
    })
    .run();

/** Skips everything that comes every day, for a trip. Returns how many days in all. */
export function skipAway(db: SyncDb, from: string, to: string): number {
  const days = getRegulars(db)
    .filter((r) => r.unit === 'day')
    .flatMap((r) => daysOf(r, from, to))
    .filter((d) => !d.skipped);
  db.transaction((tx) => days.forEach((d) => skipDay(tx, d.regular.id, d.day, true)));
  return days.length;
}
