import type { SyncDb } from '@/shared/db/types';
import { getValue, setValue } from '@/shared/db/values';
import { addDays, addMonths } from '@/shared/lib/dates';

export type BudgetView = 'jar' | 'days';
/** What happens to money left at the end of a month. */
export type Leftover = 'ask' | 'carry' | 'fresh';
export type MoneySettings = {
  /** The day of the month it starts on, such as pay day. */
  startDay: number;
  leftover: Leftover;
  /** How the budget is shown. */
  view: BudgetView;
  /** Each day, to write down what was spent. Only while there is a budget. */
  remind: boolean;
  remindAt: number;
};
const KEY = 'money';
const DEFAULTS: MoneySettings = {
  startDay: 1,
  leftover: 'ask',
  view: 'jar',
  remind: true,
  remindAt: 21 * 60,
};

/** Before it could ask, this was only a switch for adding it on. */
export function getMoneySettings(db: SyncDb): MoneySettings {
  const { carry, ...saved } = getValue<MoneySettings & { carry?: boolean }>(db, KEY, DEFAULTS);
  return carry ? { ...saved, leftover: 'carry' } : saved;
}
export const changeMoneySettings = (db: SyncDb, change: Partial<MoneySettings>) =>
  setValue(db, KEY, { ...getMoneySettings(db), ...change });

type Answer = Exclude<Leftover, 'ask'>;
const ANSWERS = 'money.leftovers';
/** What was answered for each month, by its first day. */
export const getLeftoverAnswers = (db: SyncDb) =>
  getValue<Partial<Record<string, Answer>>>(db, ANSWERS, {});
export const answerLeftover = (db: SyncDb, { start }: Month, answer: Answer) =>
  setValue(db, ANSWERS, { ...getLeftoverAnswers(db), [start]: answer });

/** A money month, which can start on any day up to the 28th. */
export type Month = { start: string; end: string };

const startIn = (first: string, startDay: number) => addDays(addMonths(first, 0), startDay - 1);

export function monthOf(day: string, startDay: number): Month {
  const here = startIn(day, startDay);
  const start = here <= day ? here : startIn(addMonths(day, -1), startDay);
  return { start, end: addDays(startIn(addMonths(start, 1), startDay), -1) };
}
export const monthBefore = ({ start }: Month, startDay: number) =>
  monthOf(addDays(start, -1), startDay);
export const monthAfter = ({ end }: Month, startDay: number) => monthOf(addDays(end, 1), startDay);
