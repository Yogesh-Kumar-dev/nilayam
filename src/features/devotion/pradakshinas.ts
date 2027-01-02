import { and, asc, desc, eq, gt, sql } from 'drizzle-orm';

import { getContacts, saveContact, type Contact } from '@/features/household/contacts';
import { isTemple } from '@/features/household/roles';
import type { SyncDb } from '@/shared/db/types';

import { formatCount, type DayRead } from './readings';
import { pradakshinaLogs, pradakshinas } from './schema';

export type Pradakshina = {
  id: number;
  god: string;
  templeId: number | null;
  /** Null once its place is gone from the address book. */
  temple: string | null;
  /** Rounds on the day it was asked about, and on every day together. */
  count: number;
  total: number;
};

/** Temples are places in the address book, so each is kept once, with its address. */
export const getTemples = (db: SyncDb): Contact[] => getContacts(db).filter(isTemple);

export function getPradakshinas(db: SyncDb, day: string): Pradakshina[] {
  const places = getContacts(db);
  const logs = db.select().from(pradakshinaLogs).all();
  return db
    .select()
    .from(pradakshinas)
    .orderBy(asc(pradakshinas.id))
    .all()
    .map(({ id, god, templeId }) => {
      const mine = logs.filter((l) => l.pradakshinaId === id);
      return {
        id,
        god,
        templeId,
        temple: places.find((p) => p.id === templeId)?.name ?? null,
        count: mine.find((l) => l.day === day)?.count ?? 0,
        total: mine.reduce((sum, l) => sum + l.count, 0),
      };
    });
}
export const getPradakshina = (db: SyncDb, id: number, day: string) =>
  getPradakshinas(db, day).find((p) => p.id === id);

/** One already in the address book, or the name of a new one. */
export type Temple = { id: number } | { name: string };

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function savePradakshina(
  db: SyncDb,
  { god, temple }: { god: string; temple: Temple },
  id?: number,
): number {
  return db.transaction((tx) => {
    const templeId = 'id' in temple ? temple.id : addTemple(tx, temple.name);
    const values = { god: god.trim(), templeId };
    if (id === undefined) {
      return tx.insert(pradakshinas).values(values).returning({ id: pradakshinas.id }).get().id;
    }
    tx.update(pradakshinas).set(values).where(eq(pradakshinas.id, id)).run();
    return id;
  });
}

/** Typing the name of one that is there already uses that one. */
function addTemple(db: SyncDb, name: string): number {
  const known = getTemples(db).find((t) => same(t.name, name));
  if (known) return known.id;
  return saveContact(db, {
    group: 'places',
    name,
    role: 'Temple',
    address: '',
    mapLink: null,
    note: '',
    phones: [],
    thingIds: [],
    issueIds: [],
  });
}

/** Another one for the same god in the same temple, whose count should go on instead. */
export const findTwin = (
  all: readonly Pradakshina[],
  god: string,
  temple: string,
  id?: number,
) => all.find((p) => p.id !== id && same(p.god, god) && same(p.temple ?? '', temple));

export const deletePradakshina = (db: SyncDb, id: number) =>
  db.delete(pradakshinas).where(eq(pradakshinas.id, id)).run();

/** Less than nothing is a tap taken back right after it. */
export function addRounds(db: SyncDb, pradakshinaId: number, day: string, rounds: number) {
  if (rounds === 0) return;
  db.insert(pradakshinaLogs)
    .values({ pradakshinaId, day, count: Math.max(0, rounds) })
    .onConflictDoUpdate({
      target: [pradakshinaLogs.pradakshinaId, pradakshinaLogs.day],
      set: { count: sql`max(0, ${pradakshinaLogs.count} + ${rounds})` },
    })
    .run();
}

/** The days there were any, latest first. */
export const getDaysWalked = (db: SyncDb, pradakshinaId: number, most: number): DayRead[] =>
  db
    .select({ day: pradakshinaLogs.day, count: pradakshinaLogs.count })
    .from(pradakshinaLogs)
    .where(and(eq(pradakshinaLogs.pradakshinaId, pradakshinaId), gt(pradakshinaLogs.count, 0)))
    .orderBy(desc(pradakshinaLogs.day))
    .limit(most)
    .all();

/** "11 today, 242 total" */
export const describeRounds = ({ count, total }: Pick<Pradakshina, 'count' | 'total'>) =>
  total === 0
    ? 'None yet'
    : `${count === 0 ? 'None' : formatCount(count)} today, ${formatCount(total)} total`;
