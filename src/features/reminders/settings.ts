import type { SyncDb } from '@/shared/db/types';
import { getValue, setValue } from '@/shared/db/values';

import { USUAL_DEITY, type DeityName } from '@/shared/ui/characters/cast';

import type { Ring } from './constants';

export type ReminderSettings = {
  /** Who reminds you. */
  deity: DeityName;
  /** Whether the app has offered medicine reminders yet. */
  asked: boolean;
  medicines: boolean;
  medicineRing: Ring;
  /** For a new chore. Each one can have its own. */
  choreRing: Ring;
  vibrate: boolean;
  /** No sound for chores and water. Medicines still ring. */
  quiet: boolean;
  quietFrom: number;
  quietTo: number;
  dates: boolean;
  /** Minutes until a second reminder for a dose still waiting. 0 is never. */
  again: 0 | 15 | 30;
  /** Off by default: a notification can be read without unlocking the phone. */
  showNames: boolean;
};

export type WaterSettings = {
  remind: boolean;
  ring: Ring;
  goal: number;
  everyMinutes: number;
  from: number;
  to: number;
};

const REMINDERS: ReminderSettings = {
  deity: USUAL_DEITY,
  asked: false,
  medicines: false,
  medicineRing: 'alarm',
  choreRing: 'alarm',
  vibrate: true,
  quiet: true,
  quietFrom: 22 * 60,
  quietTo: 7 * 60,
  dates: true,
  again: 15,
  showNames: false,
};
const WATER: WaterSettings = {
  remind: false,
  ring: 'once',
  goal: 8,
  everyMinutes: 120,
  from: 540,
  to: 1260,
};

export const getReminderSettings = (db: SyncDb) => getValue(db, 'reminders.settings', REMINDERS);
export const changeReminderSettings = (db: SyncDb, change: Partial<ReminderSettings>) =>
  setValue(db, 'reminders.settings', { ...getReminderSettings(db), ...change });

export const getWaterSettings = (db: SyncDb) => getValue(db, 'reminders.water', WATER);
export const changeWaterSettings = (db: SyncDb, change: Partial<WaterSettings>) =>
  setValue(db, 'reminders.water', { ...getWaterSettings(db), ...change });
