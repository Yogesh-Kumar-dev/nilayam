import { and, asc, desc, eq, gte, isNotNull, lte } from 'drizzle-orm';

import { thingHistory, things } from '@/features/household/schema';
import { addEntry } from '@/features/household/things';
import type { SyncDb } from '@/shared/db/types';
import { addDays, daysBetween } from '@/shared/lib/dates';

import { MONEY_KINDS, type MoneyKind } from './constants';
import { getEnvelopes, outsideEnvelopes, takenBy, type Envelope } from './envelopes';
import { kindFor, kinds } from './kinds';
import {
  getLeftoverAnswers,
  getMoneySettings,
  monthBefore,
  monthOf,
  type Leftover,
  type Month,
} from './months';
import { daysOf, getRegulars, type RegularDay } from './regulars';
import { budgets, expenses } from './schema';

export type Expense = typeof expenses.$inferSelect;
export type ExpenseInput = Pick<Expense, 'kind' | 'name' | 'amount' | 'day'> &
  Partial<Pick<Expense, 'envelopeId'>>;

export const getExpense = (db: SyncDb, id: number) =>
  db.select().from(expenses).where(eq(expenses.id, id)).get();
export const deleteExpense = (db: SyncDb, id: number) =>
  db.delete(expenses).where(eq(expenses.id, id)).run();

/** Gives its id, for whatever it was written down from. */
export const addExpense = (db: SyncDb, input: ExpenseInput): number =>
  db.insert(expenses).values(input).returning({ id: expenses.id }).get().id;

/** One for a thing goes into that thing's history, and is counted from there. */
export function saveExpense(db: SyncDb, input: ExpenseInput, thingId: number | null, id?: number) {
  const values = { ...input, name: input.name.trim() };
  if (thingId === null) {
    if (id === undefined) addExpense(db, values);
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
      envelopeId: input.envelopeId,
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
  /** What it was kept aside in, or null for everyday money. */
  envelopeId: number | null;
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
      envelopeId: e.envelopeId,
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
      envelopeId: entry.envelopeId,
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
      envelopeId: null,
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

/**
 * From this month on. What is only for this month is not in the next ones, so those
 * envelopes are added to this month alone.
 */
export function setMonthBudget(db: SyncDb, month: Month, amount: number) {
  const extra = total(getEnvelopes(db, month));
  db.transaction((tx) => {
    const base = extra < amount ? amount - extra : amount;
    setBudget(tx, month, base, false);
    if (base !== amount) setBudget(tx, month, amount, true);
  });
}

const firstBudget = (db: SyncDb) =>
  db.select().from(budgets).orderBy(asc(budgets.month)).limit(1).get()?.month;

/** A month that is over and had something left. */
export type Closing = {
  month: Month;
  left: number;
  /** What was decided, by an answer or by the setting. */
  choice: Leftover;
  /** Bills of that month without an amount, which would make it less. */
  unknown: string[];
  /** Whether anything but regulars was written down. Without that, it isn't really left. */
  recorded: boolean;
};

/** Goes through the months before, as each can add to the next. Never carries a debt. */
function leftBefore(db: SyncDb, month: Month): { carried: number; closing: Closing | null } {
  const { startDay, leftover } = getMoneySettings(db);
  const first = firstBudget(db);
  if (!first) return { carried: 0, closing: null };
  const answers = getLeftoverAnswers(db);
  const months: Month[] = [];
  for (let m = monthBefore(month, startDay); m.end >= first && months.length < 24;) {
    months.unshift(m);
    m = monthBefore(m, startDay);
  }
  let carried = 0;
  let closing: Closing | null = null;
  for (const m of months) {
    const set = getSetBudget(db, m);
    const spent = getSpent(db, m.start, m.end);
    const left = set === null ? 0 : Math.max(0, set + carried - total(spent));
    const choice = answers[m.start] ?? leftover;
    carried = choice === 'carry' ? left : 0;
    closing =
      left === 0
        ? null
        : {
            month: m,
            left,
            choice,
            unknown: getRegulars(db)
              .filter((r) => daysOf(r, m.start, m.end).some((d) => d.unknown))
              .map((r) => r.name),
            recorded: spent.some((s) => s.from !== 'regular'),
          };
  }
  return { carried, closing };
}

/** What last month left, if anything. Asked about once, and can be changed in the budget. */
export function getClosing(db: SyncDb, today: string): Closing | null {
  const month = monthOf(today, getMoneySettings(db).startDay);
  return getSetBudget(db, month) === null ? null : leftBefore(db, month).closing;
}

/** Everything paid on one day, regulars too. */
export type MoneyDay = { day: string; amount: number; items: Spent[] };
/** What is left of the budget for choices, once everything that repeats is taken out. */
export type Everyday = {
  /** Below 0 when regulars alone are more than the budget. */
  budget: number;
  spent: number;
  kinds: { kind: MoneyKind; amount: number }[];
  /** The day it ran out. */
  ranOut: string | null;
  /** The last day it covers if the rest of the month goes like this. Null while there is too little to go by. */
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
  /** For this month alone, and kept aside until they are paid. */
  envelopes: Envelope[];
  aside: number;
  everyday: Everyday;
  /** The whole month, one after another. */
  days: MoneyDay[];
};

const daysOfMonth = (list: readonly Spent[], { start, end }: Month) =>
  Array.from({ length: daysBetween(start, end) + 1 }, (_, i): MoneyDay => {
    const day = addDays(start, i);
    const items = list.filter((s) => s.day === day);
    return { day, amount: total(items), items };
  });

/** A few days say little: one trip for groceries would look like the end of the month. */
const DAYS_FOR_PACE = 5;

function everydayOf(
  list: readonly Spent[],
  budget: number,
  aside: readonly Envelope[],
  { start, end }: Month,
  today: string,
): Everyday {
  const own = outsideEnvelopes(
    list.filter((s) => s.from !== 'regular'),
    aside,
  );
  const spent = total(own);
  const length = daysBetween(start, end) + 1;
  const gone = daysBetween(start, today) + 1;
  let left = Math.max(0, budget);
  const ranOut = daysOfMonth(own, { start, end }).find((d) => (left -= d.amount) < 0)?.day ?? null;
  // With nothing written down there is no pace to go by, and with nothing left no need.
  const known = spent > 0 && spent < budget && gone >= DAYS_FOR_PACE;
  const more = known ? Math.floor(((budget - spent) * gone) / spent) : 0;
  const last = addDays(today, Math.min(more, length));
  return {
    budget,
    spent,
    kinds: byKind(own),
    ranOut,
    lastsUntil: !known ? null : last < end ? last : end,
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
  const carried = set === null ? 0 : leftBefore(db, month).carried;
  const list = getSpent(db, month.start, today);
  const days = getRegulars(db)
    .flatMap((r) => daysOf(r, month.start, month.end))
    .filter((d) => !d.skipped);
  const unknown = days.filter((d) => d.unknown && d.day <= today);
  const coming = days.filter((d) => d.day > today).sort((a, b) => a.day.localeCompare(b.day));
  const spent = total(list);
  const kept = total(coming) + total(unknown);
  const planned = getEnvelopes(db, month);
  const aside = planned.reduce((sum, e) => sum + e.left, 0);
  const left = (set ?? 0) + carried - spent - kept - aside;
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
    kinds: byKind(list),
    unknown,
    coming,
    fixed,
    days: daysOfMonth(list, month),
    envelopes: planned,
    aside,
    everyday: everydayOf(
      list,
      (set ?? 0) + carried - fixed.total - planned.reduce((sum, e) => sum + takenBy(e), 0),
      planned,
      month,
      today,
    ),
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
