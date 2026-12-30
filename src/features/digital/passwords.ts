import { asc, eq, sql } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';

import type { LoginKind } from './constants';
import { logins } from './schema';

export type Login = typeof logins.$inferSelect;
export type LoginInput = Pick<Login, 'kind' | 'name' | 'username' | 'password' | 'note'>;
/** For the list, which never holds a password. */
export type LoginRow = Pick<Login, 'id' | 'kind' | 'name' | 'username'>;

const { id, kind, name, username } = logins;

export const getLogins = (db: SyncDb): LoginRow[] =>
  db
    .select({ id, kind, name, username })
    .from(logins)
    .orderBy(sql`${name} collate nocase`, asc(id))
    .all();

export const getLogin = (db: SyncDb, loginId: number) =>
  db.select().from(logins).where(eq(id, loginId)).get();

export const getPassword = (db: SyncDb, loginId: number): string | null =>
  db.select({ password: logins.password }).from(logins).where(eq(id, loginId)).get()?.password ??
  null;

export function saveLogin(db: SyncDb, input: LoginInput, now: number, loginId?: number) {
  const values = {
    ...input,
    name: input.name.trim(),
    username: input.username.trim(),
    note: input.note.trim(),
  };
  if (loginId === undefined) {
    db.insert(logins).values({ ...values, changedAt: now }).run();
    return;
  }
  const changed = getPassword(db, loginId) !== input.password;
  db.update(logins)
    .set({ ...values, ...(changed && { changedAt: now }) })
    .where(eq(id, loginId))
    .run();
}

export const deleteLogin = (db: SyncDb, loginId: number) =>
  db.delete(logins).where(eq(id, loginId)).run();

/** By name or user name. */
export function findLogins(all: readonly LoginRow[], search: string): LoginRow[] {
  const wanted = search.trim().toLowerCase();
  return all.filter((l) => `${l.name}\n${l.username}`.toLowerCase().includes(wanted));
}

export const kindLabels: Record<LoginKind, { one: string; many: string }> = {
  bank: { one: 'Banking', many: 'Banking' },
  website: { one: 'Website', many: 'Websites' },
  app: { one: 'App', many: 'Apps' },
};
export const KIND_ORDER: LoginKind[] = ['bank', 'website', 'app'];

// Without the ones that look alike, such as 0 and O.
const SETS = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '!@#$%*-_=+?'];
const LENGTH = 16;

/** `random` gives that many bytes from the phone's secure source. */
export function makePassword(random: (count: number) => Uint8Array): string {
  // Bytes past the last full round are thrown away, so every character is as likely.
  const below = (max: number): number => {
    const limit = 256 - (256 % max);
    for (;;) {
      const [byte] = random(1);
      if (byte < limit) return byte % max;
    }
  };
  const pick = (from: string) => from[below(from.length)];
  const all = SETS.join('');
  // One of each kind, since many sites ask for that.
  const chars = [...SETS.map(pick), ...Array.from({ length: LENGTH - SETS.length }, () => pick(all))];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = below(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}
