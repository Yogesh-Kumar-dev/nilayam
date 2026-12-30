import type { SyncDb } from '@/shared/db/types';
import { getValue, setValue } from '@/shared/db/values';

const KEY = 'backup';

/** When the last backup was saved, in milliseconds. 0 if never. */
export const getLastBackup = (db: SyncDb) => getValue(db, KEY, { at: 0 });
export const setLastBackup = (db: SyncDb, at: number) => setValue(db, KEY, { at });
