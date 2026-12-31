import { eq } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';
import { daysBetween } from '@/shared/lib/dates';

import type { DateKind } from './constants';
import { contacts, specialDates } from './schema';

export type SpecialDate = typeof specialDates.$inferSelect;
export type SpecialDateInput = Omit<SpecialDate, 'id' | 'createdAt'>;
export type Upcoming = SpecialDate & { on: string; daysAway: number };

export const getSpecialDates = (db: SyncDb): SpecialDate[] => db.select().from(specialDates).all();

/** As they are shown: without the year of someone who has passed away, so nobody turns 90. */
export function getShownDates(db: SyncDb): SpecialDate[] {
  const passed = db.select({ id: contacts.id }).from(contacts).where(eq(contacts.passed, true)).all();
  return getSpecialDates(db).map((d) =>
    passed.some((p) => p.id === d.contactId) ? { ...d, year: null } : d,
  );
}

export function saveSpecialDate(db: SyncDb, input: SpecialDateInput, id?: number) {
  const values = { ...input, name: input.name.trim() };
  if (id === undefined) db.insert(specialDates).values(values).run();
  else db.update(specialDates).set(values).where(eq(specialDates.id, id)).run();
}

export function deleteSpecialDate(db: SyncDb, id: number) {
  db.delete(specialDates).where(eq(specialDates.id, id)).run();
}

/** The day it falls on in a year. 29 February moves to the 28th when there isn't one. */
export function dayIn(year: number, { month, day }: Pick<SpecialDate, 'month' | 'day'>): string {
  const last = new Date(year, month, 0, 12).getDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${year}-${pad(month)}-${pad(Math.min(day, last))}`;
}

/** The next time it comes round, today included. */
export function nextOn(date: Pick<SpecialDate, 'month' | 'day'>, today: string): string {
  const year = Number(today.slice(0, 4));
  const thisYear = dayIn(year, date);
  return thisYear >= today ? thisYear : dayIn(year + 1, date);
}

/** Every date with its next day, soonest first. */
export const getUpcoming = (db: SyncDb, today: string): Upcoming[] =>
  getShownDates(db)
    .map((date) => {
      const on = nextOn(date, today);
      return { ...date, on, daysAway: daysBetween(today, on) };
    })
    .sort((a, b) => a.on.localeCompare(b.on) || a.name.localeCompare(b.name));

/** "Turns 29", "35 years", or null if the year isn't known. */
export function describeYears(kind: DateKind, year: number | null, on: string): string | null {
  const years = year === null || kind === 'other' || kind === 'remembrance' ? 0 : Number(on.slice(0, 4)) - year;
  if (years < 1) return null;
  return kind === 'birthday' ? `Turns ${years}` : `${years} ${years === 1 ? 'year' : 'years'}`;
}
