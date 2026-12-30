import { and, asc, eq, lt } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';
import {
  addDays,
  dayKey,
  daysBetween,
  sameDayMonths,
  timeOn,
} from '@/shared/lib/dates';

import type { ChoreOutcome, ChoreUnit } from './constants';
import { choreLogs, chores, snoozes } from './schema';

export type Chore = typeof chores.$inferSelect;
export type ChoreInput = Omit<Chore, 'id' | 'createdAt'>;
export type ChoreLog = typeof choreLogs.$inferSelect;

const MINUTE = 60_000;
const LATE_AFTER = 15 * MINUTE;

type Repeat = Pick<Chore, 'startsOn' | 'unit' | 'every'>;

/** Its day after so many repeats. The first is 0. */
function nthDay({ startsOn, unit, every }: Repeat, n: number): string {
  if (unit === 'month') return sameDayMonths(startsOn, n * every);
  return addDays(startsOn, unit === 'once' ? 0 : n * every * (unit === 'week' ? 7 : 1));
}

/** How many times it has come round by `day`, counting from 0. */
function repeatsBy(chore: Repeat, day: string): number {
  if (chore.unit === 'once') return 0;
  const longest = { day: 1, week: 7, month: 31 }[chore.unit] * chore.every;
  // Months can be shorter than this, so it may start low but never high.
  let n = Math.floor(daysBetween(chore.startsOn, day) / longest);
  while (nthDay(chore, n + 1) <= day) n++;
  return n;
}

/** Its latest day up to and including `day`, or null if it hasn't started. */
export const latestOn = (chore: Repeat, day: string): string | null =>
  day < chore.startsOn ? null : nthDay(chore, repeatsBy(chore, day));

/** Its first day after `day`, or null if there is none. */
export function nextAfter(chore: Repeat, day: string): string | null {
  if (day < chore.startsOn) return chore.startsOn;
  return chore.unit === 'once' ? null : nthDay(chore, repeatsBy(chore, day) + 1);
}

export type ChoreState = 'doing' | 'late' | 'due' | 'later' | 'finished';
export type ChoreNow = Chore & {
  state: ChoreState;
  /** The day it is about: the one waiting, or else the next. */
  day: string;
  log: ChoreLog | null;
};

/** Where a chore stands. Only its latest day counts, so missed ones never pile up. */
export function choreNow(chore: Chore, logs: readonly ChoreLog[], now: number): ChoreNow {
  const today = dayKey(new Date(now));
  const latest = latestOn(chore, today);
  if (latest) {
    const log = logs.find((l) => l.choreId === chore.id && l.day === latest) ?? null;
    if (!log?.outcome) {
      const state = log?.startedAt
        ? 'doing'
        : now - timeOn(latest, chore.minuteOfDay) >= LATE_AFTER
          ? 'late'
          : 'due';
      return { ...chore, state, day: latest, log };
    }
    const next = nextAfter(chore, today);
    if (!next) return { ...chore, state: 'finished', day: latest, log };
    return { ...chore, state: 'later', day: next, log: null };
  }
  return { ...chore, state: 'later', day: chore.startsOn, log: null };
}

const order: ChoreState[] = ['doing', 'late', 'due', 'later', 'finished'];

export function getChores(db: SyncDb, now: number): ChoreNow[] {
  const logs = db.select().from(choreLogs).all();
  return db
    .select()
    .from(chores)
    .orderBy(asc(chores.name))
    .all()
    .map((chore) => choreNow(chore, logs, now))
    .sort(
      (a, b) =>
        order.indexOf(a.state) - order.indexOf(b.state) ||
        a.day.localeCompare(b.day) ||
        a.minuteOfDay - b.minuteOfDay,
    );
}

export const getChore = (db: SyncDb, id: number) =>
  db.select().from(chores).where(eq(chores.id, id)).get();

export function saveChore(db: SyncDb, input: ChoreInput, id?: number) {
  const values = { ...input, name: input.name.trim() };
  if (id === undefined) db.insert(chores).values(values).run();
  else db.update(chores).set(values).where(eq(chores.id, id)).run();
}

export const deleteChore = (db: SyncDb, id: number) =>
  db.delete(chores).where(eq(chores.id, id)).run();

const at = (id: number, day: string) => and(eq(choreLogs.choreId, id), eq(choreLogs.day, day));
const isOpen = (db: SyncDb, id: number, day: string) =>
  !db.select().from(choreLogs).where(at(id, day)).get()?.outcome;

/** Starting twice changes nothing, so the first time stands. */
export function startChore(db: SyncDb, id: number, day: string, now: number) {
  const chore = getChore(db, id);
  if (!chore) return;
  db.insert(choreLogs)
    .values({ choreId: id, day, startedAt: now, checkAt: now + chore.minutes * MINUTE })
    .onConflictDoNothing()
    .run();
}

/** Asks again later. */
export function giveMoreTime(db: SyncDb, id: number, day: string, checkAt: number) {
  if (isOpen(db, id, day)) db.update(choreLogs).set({ checkAt }).where(at(id, day)).run();
}

export function finishChore(db: SyncDb, id: number, day: string, outcome: ChoreOutcome, now: number) {
  if (!getChore(db, id) || !isOpen(db, id, day)) return;
  db.insert(choreLogs)
    .values({ choreId: id, day, outcome, finishedAt: now })
    .onConflictDoUpdate({
      target: [choreLogs.choreId, choreLogs.day],
      set: { outcome, finishedAt: now },
    })
    .run();
}

export function snooze(db: SyncDb, id: string, until: number) {
  // Old ones no longer mean anything.
  db.delete(snoozes).where(lt(snoozes.until, until - 24 * 60 * MINUTE)).run();
  db.insert(snoozes)
    .values({ id, until })
    .onConflictDoUpdate({ target: snoozes.id, set: { until } })
    .run();
}
export const getSnoozes = (db: SyncDb) =>
  new Map(db.select().from(snoozes).all().map((s) => [s.id, s.until]));

const units: Record<Exclude<ChoreUnit, 'once'>, string> = { day: 'day', week: 'week', month: 'month' };

/** "once", "every day" or "every 2 weeks" */
export function describeRepeat({ unit, every }: Pick<Chore, 'unit' | 'every'>): string {
  if (unit === 'once') return 'once';
  return every === 1 ? `every ${units[unit]}` : `every ${every} ${units[unit]}s`;
}
