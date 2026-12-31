import { and, asc, eq } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';
import {
  dayKey,
  timeOn,
} from '@/shared/lib/dates';

import { latestOn, nextAfter } from '@/shared/lib/repeat';

import type { ChoreOutcome } from './constants';
import { choreLogs, chores } from './schema';

export { describeRepeat, latestOn, nextAfter } from '@/shared/lib/repeat';

export type Chore = typeof chores.$inferSelect;
export type ChoreInput = Omit<Chore, 'id' | 'createdAt'>;
export type ChoreLog = typeof choreLogs.$inferSelect;

const MINUTE = 60_000;
const LATE_AFTER = 15 * MINUTE;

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
