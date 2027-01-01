import { eq } from 'drizzle-orm';

import { setFamilyName } from '@/features/family/family-name';
import { ensureYou } from '@/features/family/people';
import { contacts } from '@/features/household/schema';
import type { SyncDb } from '@/shared/db/types';
import { setCooks } from '@/shared/profile/cook';
import { endWelcome } from '@/shared/profile/welcome';

export type Newcomer = { name: string; family: string; cooks: boolean };

/** Writes down the answers, all or none, so a start cut short asks again. */
export function moveIn(db: SyncDb, { name, family, cooks }: Newcomer) {
  db.transaction((tx) => {
    tx.update(contacts)
      .set({ name: name.trim().replace(/\s+/g, ' ') })
      .where(eq(contacts.id, ensureYou(tx)))
      .run();
    setFamilyName(tx, family);
    setCooks(tx, cooks);
    endWelcome(tx);
  });
}
