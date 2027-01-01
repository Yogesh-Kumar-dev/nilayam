import { and, asc, desc, eq, gte, isNotNull, lte } from 'drizzle-orm';

import { thingHistory, things } from '@/features/household/schema';
import { addEntry } from '@/features/household/things';
import type { SyncDb } from '@/shared/db/types';
import { addDays, daysBetween } from '@/shared/lib/dates';

import { MONEY_KINDS, type MoneyKind } from './constants';
import { kindFor, kinds } from './kinds';
import { getMoneySettings, monthBefore, monthOf, type Month } from './months';
import { daysOf, getRegulars, type RegularDay } from './regulars';
import { budgets, expenses } from './schema';

export type Expense = typeof expenses.$inferSelect;
export type ExpenseInput = Pick<Expense, 'kind' | 'name' | 'amount' | 'day'>;

export const getExpense = (db: SyncDb, id: number) =>
  db.select().from(expenses).where(eq(expenses.id, id)).get();
export const deleteExpense = (db: SyncDb, id: number) =>
  db.delete(expenses).where(eq(expenses.id, id)).run();

/** One for a thing goes into that thing's history, and is counted from there. */
export function saveExpense(db: SyncDb, input: ExpenseInput, thingId: number | null, id?: number) {
  const values = { ...input, name: input.name.trim() };
  if (thingId === null) {
    if (id === undefined) db.insert(expenses).values(values).run();
    else db.update(expenses).set(values).where(eq(expenses.id, id)).run();
    return;
  }
  db.transaction((tx) => {
    addEntry(tx, thingId, {
      name: values.name || kinds[input.kind].label,
      day: input.day,
      cost: input.amount,
      note: '',
      kind: input.kind,
    });
    if (id !== undefined) deleteExpense(tx, id);
  });
}

/** One payment, wherever it was written down. */
export type Spent = {
  key: string;
  kind: MoneyKind;
  name: string;
  amount: number;
  day: string;
} & (
  | { from: 'expense'; id: number }
  | { from: 'thing'; id: number; thing: string }
  | { from: 'regular'; id: number }
);

const isSpent = (d: RegularDay) => !d.skipped && !d.unknown;

/** Everything paid from one day to another, latest first. */
export function getSpent(db: SyncDb, from: string, to: string): Spent[] {
  const own = db
    .select()
    .from(expenses)
    .where(and(gte(expenses.day, from), lte(expenses.day, to)))
    .orderBy(desc(expenses.id))
    .all()
    .map((e): Spent => ({
      key: `expense:${e.id}`,
      from: 'expense',
      id: e.id,
      kind: e.kind,
      name: e.name || kinds[e.kind].label,
      amount: e.amount,
      day: e.day,
    }));
  const forThings = db
    .select({ entry: thingHistory, thing: things })
    .from(thingHistory)
    .innerJoin(things, eq(things.id, thingHistory.thingId))
    .where(
      and(isNotNull(thingHistory.cost), gte(thingHistory.day, from), lte(thingHistory.day, to)),
    )
    .orderBy(desc(thingHistory.id))
    .all()
    .filter(({ entry }) => (entry.cost ?? 0) > 0)
    .map(({ entry, thing }): Spent => ({
      key: `thing:${entry.id}`,
      from: 'thing',
      id: entry.id,
      thing: thing.name,
      kind: entry.kind ?? kindFor(thing.kind),
      name: entry.name,
      amount: entry.cost ?? 0,
      day: entry.day,
    }));
  const regular = getRegulars(db)
    .flatMap((r) => daysOf(r, from, to))
    .filter(isSpent)
    .map((d): Spent => ({
      key: `regular:${d.regular.id}:${d.day}`,
      from: 'regular',
      id: d.regular.id,
      kind: d.regular.kind,
      name: d.regular.name,
      amount: d.amount,
      day: d.day,
    }));
  return [...own, ...forThings, ...regular].sort((a, b) => b.day.localeCompare(a.day));
}

const total = (items: readonly { amount: number }[]) => items.reduce((sum, i) => sum + i.amount, 0);

/** What was set for a month: its own amount, or the last one set before it. */
export function getSetBudget(db: SyncDb, { start, end }: Month): number | null {
  const only = db
    .select()
    .from(budgets)
    .where(and(eq(budgets.onlyThis, true), gte(budgets.month, start), lte(budgets.month, end)))
    .get();
  if (only) return only.amount;
  const base = db
    .select()
    .from(budgets)
    .where(and(eq(budgets.onlyThis, false), lte(budgets.month, end)))
    .orderBy(desc(budgets.month))
    .limit(1)
    .get();
  return base?.amount ?? null;
}

export function setBudget(db: SyncDb, { start, end }: Month, amount: number, onlyThis: boolean) {
  db.transaction((tx) => {
    // A new amount from now on also replaces one that was for this month alone.
    tx.delete(budgets)
      .where(
        and(
          gte(budgets.month, start),
          lte(budgets.month, end),
          ...(onlyThis ? [eq(budgets.onlyThis, true)] : []),
        ),
      )
      .run();
    tx.insert(budgets).values({ month: start, onlyThis, amount }).run();
  });
}

const firstBudget = (db: SyncDb) =>
  db.select().from(budgets).orderBy(asc(budgets.month)).limit(1).get()?.month;

/** What was left at the end of the months before, if it is carried on. Never less than 0. */
function carriedInto(db: SyncDb, month: Month): number {
  const { startDay, carry } = getMoneySettings(db);
  const first = firstBudget(db);
  if (!carry || !first) return 0;
  const months: Month[] = [];
  for (let m = monthBefore(month, startDay); m.end >= first && months.length < 24;) {
    months.unshift(m);
    m = monthBefore(m, startDay);
  }
  return months.reduce((left, m) => {
    const set = getSetBudget(db, m);
    return set === null ? 0 : Math.max(0, set + left - total(getSpent(db, m.start, m.end)));
  }, 0);
}

/** One day of everyday money: what was paid, without regulars. */
export type EverydayDay = { day: string; amount: number; items: Spent[] };
/** What is left of the budget for choices, once everything that repeats is taken out. */
export type Everyday = {
  /** Below 0 when regulars alone are more than the budget. */
  budget: number;
  spent: number;
  kinds: { kind: MoneyKind; amount: number }[];
  /** The whole month, one after another. */
  days: EverydayDay[];
  /** The same for each day, if nothing had been spent yet. */
  daily: number;
  /** How much would be left tonight if each day had cost the same, from 0 to 1. */
  evenPace: number;
  /** The day it ran out. */
  ranOut: string | null;
  /** The last day it covers if the rest of the month goes like this. Null while it's too early. */
  lastsUntil: string | null;
};

export type Summary = {
  month: Month;
  /** Null until one is set. */
  budget: number | null;
  carried: number;
  spent: number;
  /** For regulars still to come this month, so it isn't spent twice. */
  kept: number;
  left: number;
  /** Today included. */
  daysLeft: number;
  perDay: number;
  kinds: { kind: MoneyKind; amount: number }[];
  /** Bills that are due, whose amount we don't know yet. */
  unknown: RegularDay[];
  coming: RegularDay[];
  /** Everything that repeats this month. */
  fixed: {
    total: number;
    paid: number;
    coming: number;
    /** When a bill comes. Milk every morning isn't one, or every day would be marked. */
    days: string[];
  };
  everyday: Everyday;
};

/** A few days say little: one trip for groceries would look like the end of the month. */
const DAYS_FOR_PACE = 5;

function everydayOf(
  list: readonly Spent[],
  budget: number,
  { start, end }: Month,
  today: string,
): Everyday {
  const own = list.filter((s) => s.from !== 'regular');
  const spent = total(own);
  const length = daysBetween(start, end) + 1;
  const gone = daysBetween(start, today) + 1;
  const days = Array.from({ length }, (_, i): EverydayDay => {
    const day = addDays(start, i);
    const items = own.filter((s) => s.day === day);
    return { day, amount: total(items), items };
  });
  let left = Math.max(0, budget);
  const ranOut = days.find((d) => (left -= d.amount) < 0)?.day ?? null;
  const more = spent > 0 ? Math.floor(((budget - spent) * gone) / spent) : length;
  const last = addDays(today, Math.min(more, length));
  return {
    budget,
    spent,
    kinds: byKind(own),
    days,
    daily: Math.max(0, Math.floor(budget / length)),
    evenPace: (length - gone) / length,
    ranOut,
    lastsUntil: ranOut || gone < DAYS_FOR_PACE ? null : last < end ? last : end,
  };
}

const byKind = (spent: readonly Spent[]) =>
  MONEY_KINDS.map((kind) => ({
    kind,
    amount: total(spent.filter((s) => s.kind === kind)),
  }))
    .filter((k) => k.amount > 0)
    .sort((a, b) => b.amount - a.amount);

export function getSummary(db: SyncDb, today: string): Summary {
  const month = monthOf(today, getMoneySettings(db).startDay);
  const set = getSetBudget(db, month);
  const carried = set === null ? 0 : carriedInto(db, month);
  const list = getSpent(db, month.start, today);
  const days = getRegulars(db)
    .flatMap((r) => daysOf(r, month.start, month.end))
    .filter((d) => !d.skipped);
  const unknown = days.filter((d) => d.unknown && d.day <= today);
  const coming = days.filter((d) => d.day > today).sort((a, b) => a.day.localeCompare(b.day));
  const spent = total(list);
  const kept = total(coming) + total(unknown);
  const left = (set ?? 0) + carried - spent - kept;
  const daysLeft = daysBetween(today, month.end) + 1;
  const paid = total(list.filter((s) => s.from === 'regular'));
  const fixed = {
    total: paid + kept,
    paid,
    coming: kept,
    days: days.filter((d) => d.regular.unit === 'month').map((d) => d.day),
  };
  return {
    month,
    budget: set,
    carried,
    spent,
    kept,
    left,
    daysLeft,
    perDay: Math.max(0, Math.floor(left / daysLeft)),
    kinds: byKind(list),
    unknown,
    coming,
    fixed,
    everyday: everydayOf(list, (set ?? 0) + carried - fixed.total, month, today),
  };
}

/** The kind that grew most since the same day last month. Null if there is nothing to compare. */
export function getGrowth(db: SyncDb, today: string): { kind: MoneyKind; more: number } | null {
  const { startDay } = getMoneySettings(db);
  const month = monthOf(today, startDay);
  const before = monthBefore(month, startDay);
  const sameDay = addDays(before.start, daysBetween(month.start, today));
  const old = getSpent(db, before.start, sameDay < before.end ? sameDay : before.end);
  if (old.length === 0) return null;
  const then = new Map(byKind(old).map((k) => [k.kind, k.amount]));
  const [most] = byKind(getSpent(db, month.start, today))
    .map(({ kind, amount }) => ({ kind, more: amount - (then.get(kind) ?? 0) }))
    .sort((a, b) => b.more - a.more);
  return most && most.more > 0 ? most : null;
}
