import type { SyncDb } from '@/shared/db/types';
import { getValue, setValue } from '@/shared/db/values';
import { addDays, addMonths } from '@/shared/lib/dates';

export type BudgetView = 'jar' | 'days';
export type MoneySettings = {
  /** The day of the month it starts on, such as pay day. */
  startDay: number;
  /** Whether what is left is added to the next month. */
  carry: boolean;
  /** How the budget is shown. */
  view: BudgetView;
};
const KEY = 'money';
export const getMoneySettings = (db: SyncDb) =>
  getValue<MoneySettings>(db, KEY, { startDay: 1, carry: false, view: 'jar' });
export const changeMoneySettings = (db: SyncDb, change: Partial<MoneySettings>) =>
  setValue(db, KEY, { ...getMoneySettings(db), ...change });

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
