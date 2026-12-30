import { eq } from 'drizzle-orm';

import { appMeta } from './schema';
import type { SyncDb } from './types';

/** Reads a small saved object. Anything missing takes its default. */
export function getValue<T extends object>(db: SyncDb, key: string, defaults: T): T {
  const row = db.select().from(appMeta).where(eq(appMeta.key, key)).get();
  return row ? { ...defaults, ...(JSON.parse(row.value) as Partial<T>) } : defaults;
}

export function setValue(db: SyncDb, key: string, value: object) {
  const text = JSON.stringify(value);
  db.insert(appMeta)
    .values({ key, value: text })
    .onConflictDoUpdate({ target: appMeta.key, set: { value: text } })
    .run();
}
