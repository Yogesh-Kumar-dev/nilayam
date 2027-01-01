import type { SyncDb } from '@/shared/db/types';
import { getValue, setValue } from '@/shared/db/values';

const KEY = 'profile.cooks';

/** Whether the one using this phone cooks. Meals shows only for them. */
export const getCooks = (db: SyncDb) => getValue(db, KEY, { cooks: true }).cooks;
/** Nothing in Meals is deleted, so it is all there when it is turned on again. */
export const setCooks = (db: SyncDb, cooks: boolean) => setValue(db, KEY, { cooks });
