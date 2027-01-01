import type { SyncDb } from '@/shared/db/types';
import { getValue, setValue } from '@/shared/db/values';
import { mondayOf, weekdayOf } from '@/shared/lib/dates';
import { getDiet } from '@/shared/profile/diet';

import { getTable, type Table } from '../table';
import { getWeek, type PlannedPlace } from './plans';

// ------------------------------------------------------- What there is that day

export type Menu = {
  /** What is decided that day, in order. Nobody cooking is a decision too. */
  meals: PlannedPlace[];
  /** Main meals still to decide. They are left out of the picture. */
  missing: string[];
};

const decided = (place: PlannedPlace) => Boolean(place.meal || place.off);

export function getMenu(
  db: SyncDb,
  day: string,
  table: Table = getTable(db, getDiet(db)),
): Menu {
  const places = getWeek(db, mondayOf(day), getDiet(db), table)
    .places.filter((p) => p.weekday === weekdayOf(day))
    .sort((a, b) => a.slot.minuteOfDay - b.slot.minuteOfDay);
  return {
    meals: places.filter(decided),
    // A snack nobody chose isn't missing.
    missing: places.filter((p) => !decided(p) && p.mealType !== 'snack').map((p) => p.slot.name),
  };
}

// -------------------------------------------------------------- Sending it

export type SendSettings = {
  /** Each morning there is something planned, until it is sent. */
  remind: boolean;
  remindAt: number;
};
const SETTINGS = 'meals.send';
const SENT = 'meals.sent';
const DEFAULTS: SendSettings = { remind: true, remindAt: 7 * 60 };

export const getSendSettings = (db: SyncDb) => getValue(db, SETTINGS, DEFAULTS);
export const changeSendSettings = (db: SyncDb, change: Partial<SendSettings>) =>
  setValue(db, SETTINGS, { ...getSendSettings(db), ...change });

/** Tomorrow's can go out the night before, so more than one day can be sent already. */
const getSent = (db: SyncDb) => getValue<{ days: string[] }>(db, SENT, { days: [] }).days;
export const isSent = (db: SyncDb, day: string) => getSent(db).includes(day);
export function markSent(db: SyncDb, day: string, today: string) {
  setValue(db, SENT, { days: [...new Set([...getSent(db).filter((d) => d >= today), day])] });
}

const NOON = 12 * 60;
/** Whether the hall offers it: in the morning, with something to send. */
export const isTimeToSend = (db: SyncDb, today: string, minute: number, table?: Table) =>
  minute < NOON &&
  getSendSettings(db).remind &&
  !isSent(db, today) &&
  getMenu(db, today, table).meals.length > 0;
