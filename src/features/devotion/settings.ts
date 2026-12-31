import type { SyncDb } from '@/shared/db/types';
import { getValue, setValue } from '@/shared/db/values';

export type DevotionSettings = {
  /** The size of the words when reading. */
  size: number;
  /** Reads in the other letters, where there are some. */
  other: boolean;
};
const USUAL: DevotionSettings = { size: 26, other: false };
export const SMALLEST = 18;
export const LARGEST = 44;

export const getDevotionSettings = (db: SyncDb) => getValue(db, 'devotion.settings', USUAL);
export const changeDevotionSettings = (db: SyncDb, change: Partial<DevotionSettings>) =>
  setValue(db, 'devotion.settings', { ...getDevotionSettings(db), ...change });
