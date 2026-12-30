import { eq } from 'drizzle-orm';

import type { Diet } from '@/features/meals/constants';
import { appMeta } from '@/shared/db/schema';
import type { SyncDb } from '@/shared/db/types';

/** What someone eats. `egg` is vegetarian plus egg; `nonveg` is everything. */
const KEY = 'profile.diet';

export function getDiet(db: SyncDb): Diet {
  const row = db.select().from(appMeta).where(eq(appMeta.key, KEY)).get();
  return (row?.value as Diet | undefined) ?? 'nonveg';
}

export function setDiet(db: SyncDb, diet: Diet) {
  db.insert(appMeta)
    .values({ key: KEY, value: diet })
    .onConflictDoUpdate({ target: appMeta.key, set: { value: diet } })
    .run();
}
