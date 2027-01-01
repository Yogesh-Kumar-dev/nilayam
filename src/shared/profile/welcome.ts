import type { SyncDb } from '@/shared/db/types';
import { getValue, setValue } from '@/shared/db/values';

const KEY = 'profile.welcome';

/**
 * Written only when the database is new. Without it someone already lives here, as in an
 * older Nilayam or a restored backup, and they are never asked.
 */
export const startWelcome = (db: SyncDb) => setValue(db, KEY, { waiting: true });
export const isNew = (db: SyncDb) => getValue(db, KEY, { waiting: false }).waiting;
export const endWelcome = (db: SyncDb) => setValue(db, KEY, { waiting: false });
