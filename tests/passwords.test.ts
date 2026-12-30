import { beforeEach, describe, expect, it } from 'vitest';

import {
  deleteLogin,
  findLogins,
  getLogin,
  getLogins,
  getPassword,
  makePassword,
  saveLogin,
  type LoginInput,
} from '@/features/digital/passwords';

import { createTestDb } from './db';

const login = (o: Partial<LoginInput> = {}): LoginInput => ({
  kind: 'website',
  name: ' Postbox Mail ',
  username: 'home@example.com',
  password: ' Quiet-Lamp-77 ',
  note: '',
  ...o,
});

let db: ReturnType<typeof createTestDb>;
beforeEach(() => {
  db = createTestDb();
});

describe('saved passwords', () => {
  it('keep the password exactly as typed, and leave it out of the list', () => {
    saveLogin(db, login(), 1000);
    expect(getLogins(db)).toEqual([
      { id: 1, kind: 'website', name: 'Postbox Mail', username: 'home@example.com' },
    ]);
    expect(getPassword(db, 1)).toBe(' Quiet-Lamp-77 ');
  });

  it('remember when the password itself last changed', () => {
    saveLogin(db, login(), 1000);
    saveLogin(db, login({ note: 'Asks every 6 months' }), 2000, 1);
    expect(getLogin(db, 1)?.changedAt).toBe(1000);
    saveLogin(db, login({ password: 'new' }), 3000, 1);
    expect(getLogin(db, 1)?.changedAt).toBe(3000);
    deleteLogin(db, 1);
    expect(getPassword(db, 1)).toBeNull();
  });

  it('are found by name or user name, in order whatever the capitals', () => {
    saveLogin(db, login({ name: 'zebra' }), 1);
    saveLogin(db, login({ name: 'Apple', username: 'me' }), 1);
    saveLogin(db, login({ name: 'bank' }), 1);
    expect(getLogins(db).map((l) => l.name)).toEqual(['Apple', 'bank', 'zebra']);
    expect(findLogins(getLogins(db), ' ZEB ').map((l) => l.name)).toEqual(['zebra']);
    expect(findLogins(getLogins(db), 'example').map((l) => l.name)).toEqual(['bank', 'zebra']);
  });

  it('need a name and a password', () => {
    expect(() => saveLogin(db, login({ name: '  ' }), 1)).toThrow();
    expect(() => saveLogin(db, login({ password: '' }), 1)).toThrow();
  });
});

describe('a strong password', () => {
  const random = (count: number) => crypto.getRandomValues(new Uint8Array(count));

  it('has 16 characters, some of each kind and none that look alike', () => {
    const made = Array.from({ length: 300 }, () => makePassword(random));
    for (const password of made) {
      expect(password).toHaveLength(16);
      expect(password).toMatch(/[A-Z]/);
      expect(password).toMatch(/[a-z]/);
      expect(password).toMatch(/[2-9]/);
      expect(password).toMatch(/[^A-Za-z0-9]/);
      expect(password).not.toMatch(/[0O1lI\s]/);
    }
    expect(new Set(made).size).toBe(300);
  });

  it('throws away bytes that would make some characters likelier', () => {
    const bytes = [255, 254, ...Array.from({ length: 60 }, (_, i) => i)];
    let used = 0;
    makePassword(() => new Uint8Array([bytes[used++ % bytes.length]]));
    // 16 characters and 15 swaps, plus at least the two thrown away.
    expect(used).toBeGreaterThanOrEqual(33);
  });
});
