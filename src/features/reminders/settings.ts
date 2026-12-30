import type { SyncDb } from '@/shared/db/types';
import { getValue, setValue } from '@/shared/db/values';

export type ReminderSettings = {
  /** Whether the app has offered medicine reminders yet. */
  asked: boolean;
  medicines: boolean;
  dates: boolean;
  /** Minutes until a second reminder for a dose still waiting. 0 is never. */
  again: 0 | 15 | 30;
  /** Off by default: a notification can be read without unlocking the phone. */
  showNames: boolean;
};

export type WaterSettings = {
  remind: boolean;
  goal: number;
  everyMinutes: number;
  from: number;
  to: number;
};

const REMINDERS: ReminderSettings = {
  asked: false,
  medicines: false,
  dates: true,
  again: 15,
  showNames: false,
};
const WATER: WaterSettings = { remind: false, goal: 8, everyMinutes: 120, from: 540, to: 1260 };

export const getReminderSettings = (db: SyncDb) => getValue(db, 'reminders.settings', REMINDERS);
export const changeReminderSettings = (db: SyncDb, change: Partial<ReminderSettings>) =>
  setValue(db, 'reminders.settings', { ...getReminderSettings(db), ...change });

export const getWaterSettings = (db: SyncDb) => getValue(db, 'reminders.water', WATER);
export const changeWaterSettings = (db: SyncDb, change: Partial<WaterSettings>) =>
  setValue(db, 'reminders.water', { ...getWaterSettings(db), ...change });
