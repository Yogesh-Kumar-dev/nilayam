import { and, asc, eq, gte } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';
import { addDays, formatDays, hasDay, weekdayOf } from '@/shared/lib/dates';
import { describeRepeat, nextAfter } from '@/shared/lib/repeat';

import { regularDays, regularPrices, regulars, regularStretches } from './schema';

type Row = typeof regulars.$inferSelect;
type Price = { startsOn: string; amount: number };
type Different = { day: string; skipped: boolean; amount: number | null };
type Stretch = Pick<
  Row,
  'countsFrom' | 'endedOn' | 'startsOn' | 'unit' | 'every' | 'daysMask' | 'fixed'
>;
export type Regular = Row & {
  prices: Price[];
  different: Different[];
  /** How it came round before, oldest first. */
  earlier: Stretch[];
};
export type RegularInput = Pick<
  Row,
  'name' | 'kind' | 'startsOn' | 'unit' | 'every' | 'daysMask' | 'fixed'
> & { amount: number };

export function getRegulars(db: SyncDb): Regular[] {
  const prices = db.select().from(regularPrices).orderBy(asc(regularPrices.startsOn)).all();
  const days = db.select().from(regularDays).all();
  const stretches = db
    .select()
    .from(regularStretches)
    .orderBy(asc(regularStretches.endedOn))
    .all();
  return db
    .select()
    .from(regulars)
    .orderBy(asc(regulars.name), asc(regulars.id))
    .all()
    .map((r) => ({
      ...r,
      prices: prices.filter((p) => p.regularId === r.id),
      different: days.filter((d) => d.regularId === r.id),
      earlier: stretches.filter((s) => s.regularId === r.id),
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
  /** As it was that day, which may not be how it is now. */
  fixed: boolean;
  skipped: boolean;
  /** Still waiting to hear how much it was. */
  unknown: boolean;
};

const earliest = (a: string, b: string | null) => (b !== null && b < a ? b : a);
const latest = (a: string, b: string | null) => (b !== null && b > a ? b : a);

/** Each day it comes round from one day to another, both included. */
export const daysOf = (regular: Regular, from: string, to: string): RegularDay[] =>
  [...regular.earlier, regular].flatMap((stretch) =>
    daysIn(regular, stretch, latest(from, stretch.countsFrom), earliest(to, stretch.endedOn)),
  );

function daysIn(regular: Regular, stretch: Stretch, from: string, to: string): RegularDay[] {
  const { unit, daysMask, fixed } = stretch;
  const found: RegularDay[] = [];
  for (
    let day = nextAfter(stretch, addDays(from, -1));
    day !== null && day <= to;
    day = nextAfter(stretch, day)
  ) {
    if (unit === 'day' && !hasDay(daysMask, weekdayOf(day))) continue;
    const other = regular.different.find((d) => d.day === day);
    found.push({
      regular,
      day,
      amount: other?.amount ?? (fixed ? priceOn(regular, day) : guessFor(regular, day)),
      fixed,
      skipped: other?.skipped ?? false,
      unknown: !fixed && other?.amount == null && !other?.skipped,
    });
  }
  return found;
}

export const describeRegular = (r: Pick<Row, 'unit' | 'every' | 'daysMask'>) =>
  r.unit === 'day' && r.every === 1
    ? formatDays(r.daysMask)
    : describeRepeat(r).replace(/^./, (l) => l.toUpperCase());

type Pattern = Pick<Row, 'startsOn' | 'unit' | 'every' | 'daysMask'>;
const samePattern = (a: Pattern, b: Pattern) =>
  a.startsOn === b.startsOn &&
  a.unit === b.unit &&
  a.every === b.every &&
  a.daysMask === b.daysMask;

/** Whether it has come round before today, so there is a past to keep. */
function hasPast(regular: Regular, today: string): boolean {
  const first = [...regular.earlier, regular]
    .map((s) => latest(s.startsOn, s.countsFrom))
    .reduce(earliest);
  return daysOf(regular, first, addDays(today, -1)).length > 0;
}

/** Whether a change could also be meant for its old days, so we have to ask. */
export const couldChangePast = (
  regular: Regular,
  input: Pattern & { amount: number },
  today: string,
) =>
  hasPast(regular, today) &&
  (priceOn(regular, today) !== input.amount || !samePattern(regular, input));

/** Puts its days until yesterday aside as they are, so what changes next can't touch them. */
function keepPast(db: SyncDb, regular: Regular, today: string) {
  const { id, countsFrom, startsOn, unit, every, daysMask, fixed } = regular;
  const endedOn = earliest(addDays(today, -1), regular.endedOn);
  if (latest(startsOn, countsFrom) <= endedOn) {
    db.insert(regularStretches)
      .values({ regularId: id, countsFrom, endedOn, startsOn, unit, every, daysMask, fixed })
      .run();
  }
  db.update(regulars).set({ countsFrom: today }).where(eq(regulars.id, id)).run();
}

/**
 * Changes keep the past and count from today, unless `past` says to put the old days right too.
 * Days it was stopped, skipped or had its own amount stay that way, and so does whether we ask.
 */
export function saveRegular(
  db: SyncDb,
  { amount, ...input }: RegularInput,
  today: string,
  id?: number,
  past = false,
): number {
  const values = { ...input, name: input.name.trim() };
  return db.transaction((tx) => {
    const before = id === undefined ? undefined : getRegular(tx, id);
    if (id === undefined || !before) {
      const regularId = tx.insert(regulars).values(values).returning({ id: regulars.id }).get().id;
      tx.insert(regularPrices).values({ regularId, startsOn: input.startsOn, amount }).run();
      return regularId;
    }
    const { startsOn, unit, every, daysMask } = input;
    const moved = !samePattern(before, input);
    const old = hasPast(before, today);
    if (old && (before.fixed !== input.fixed || (moved && !past))) keepPast(tx, before, today);
    if (!old) {
      tx.delete(regularStretches).where(eq(regularStretches.regularId, id)).run();
      tx.update(regulars).set({ countsFrom: null }).where(eq(regulars.id, id)).run();
    } else if (moved && past) {
      tx.update(regularStretches)
        .set({ startsOn, unit, every, daysMask })
        .where(eq(regularStretches.regularId, id))
        .run();
    }
    tx.update(regulars).set(values).where(eq(regulars.id, id)).run();
    if (priceOn(before, today) !== amount) {
      const from = old && !past ? latest(today, startsOn) : startsOn;
      tx.delete(regularPrices)
        .where(
          and(
            eq(regularPrices.regularId, id),
            ...(old && !past ? [gte(regularPrices.startsOn, from)] : []),
          ),
        )
        .run();
      tx.insert(regularPrices).values({ regularId: id, startsOn: from, amount }).run();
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
/** Comes again from today. The days in between stay empty. */
export function resumeRegular(db: SyncDb, id: number, today: string) {
  db.transaction((tx) => {
    const regular = getRegular(tx, id);
    if (!regular || regular.endedOn === null) return;
    keepPast(tx, regular, today);
    tx.update(regulars).set({ endedOn: null }).where(eq(regulars.id, id)).run();
  });
}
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

/** What one day cost. The usual amount isn't written down, so it still follows a corrected price. */
export function setDayAmount(db: SyncDb, { regular, day, fixed }: RegularDay, amount: number) {
  if (fixed && amount === priceOn(regular, day)) skipDay(db, regular.id, day, false);
  else setAmount(db, regular.id, day, amount);
}

/** Skips everything that comes every day, for a trip. Returns how many days in all. */
export function skipAway(db: SyncDb, from: string, to: string): number {
  const days = getRegulars(db)
    .filter((r) => r.unit === 'day')
    .flatMap((r) => daysOf(r, from, to))
    .filter((d) => !d.skipped);
  db.transaction((tx) => days.forEach((d) => skipDay(tx, d.regular.id, d.day, true)));
  return days.length;
}
