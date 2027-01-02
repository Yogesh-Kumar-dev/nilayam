import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addRounds,
  deletePradakshina,
  describeRounds,
  findTwin,
  getDaysWalked,
  getPradakshina,
  getPradakshinas,
  getTemples,
  savePradakshina,
} from '@/features/devotion/pradakshinas';
import { pradakshinaLogs } from '@/features/devotion/schema';
import { deleteContact, getContacts, saveContact } from '@/features/household/contacts';

import { createTestDb } from './db';

vi.mock('react-native', () => ({ Linking: {}, Platform: { OS: 'android' }, Share: {} }));

const TODAY = '2027-01-14';
const YESTERDAY = '2027-01-13';
let db: ReturnType<typeof createTestDb>;
const at = (id: number, day = TODAY) => getPradakshina(db, id, day)!;
const place = (name: string, role = '') =>
  saveContact(db, {
    group: 'places', name, role, address: '', mapLink: null, note: '', phones: [], thingIds: [], issueIds: [],
  });
beforeEach(() => {
  db = createTestDb();
});

describe('temples', () => {
  it('come from the places in the address book', () => {
    const hill = place('Hill', 'Temple');
    const gudi = place('Sivalayam gudi');
    place('Corner shop', 'Shop');
    expect(getTemples(db).map((t) => t.id).sort()).toEqual([hill, gudi].sort());
  });
  it('are added there when new, and once for two gods', () => {
    const id = savePradakshina(db, { god: ' Hanuman ', temple: { name: ' By the lake ' } });
    savePradakshina(db, { god: 'Ganesha', temple: { name: 'by the LAKE' } });
    expect(at(id)).toMatchObject({ god: 'Hanuman', temple: 'By the lake' });
    expect(getContacts(db)).toHaveLength(1);
    expect(getContacts(db)[0]).toMatchObject({ group: 'places', role: 'Temple' });
  });
  it('can be deleted without losing a count', () => {
    const templeId = place('Hill', 'Temple');
    const id = savePradakshina(db, { god: 'Hanuman', temple: { id: templeId } });
    addRounds(db, id, TODAY, 11);
    deleteContact(db, templeId);
    expect(at(id)).toMatchObject({ templeId: null, temple: null, total: 11 });
  });
});

describe('rounds', () => {
  it('are kept for each day and in all, apart for each god', () => {
    const temple = { name: 'Hill' };
    const one = savePradakshina(db, { god: 'Hanuman', temple });
    const two = savePradakshina(db, { god: 'Ganesha', temple });
    expect(describeRounds(at(one))).toBe('None yet');
    addRounds(db, one, YESTERDAY, 1000);
    expect(describeRounds(at(one))).toBe('None today, 1,000 total');
    addRounds(db, one, TODAY, 3);
    addRounds(db, one, TODAY, 2);
    expect(at(one)).toMatchObject({ count: 5, total: 1005 });
    expect(at(two)).toMatchObject({ count: 0, total: 0 });
    expect(getDaysWalked(db, one, 30)).toEqual([
      { day: TODAY, count: 5 },
      { day: YESTERDAY, count: 1000 },
    ]);
  });
  it('take back a slip, and never go below none', () => {
    const id = savePradakshina(db, { god: 'Hanuman', temple: { name: 'Hill' } });
    addRounds(db, id, TODAY, 1);
    addRounds(db, id, TODAY, -1);
    addRounds(db, id, TODAY, -1);
    expect(at(id)).toMatchObject({ count: 0, total: 0 });
    expect(getDaysWalked(db, id, 30)).toEqual([]);
  });
  it('go with what they belong to, and stay through a change', () => {
    const id = savePradakshina(db, { god: 'Hanuman', temple: { name: 'Hill' } });
    addRounds(db, id, TODAY, 4);
    savePradakshina(db, { god: 'Anjaneya', temple: { name: 'Lake' } }, id);
    expect(at(id)).toMatchObject({ god: 'Anjaneya', temple: 'Lake', total: 4 });
    expect(findTwin(getPradakshinas(db, TODAY), 'anjaneya', 'lake')?.id).toBe(id);
    expect(findTwin(getPradakshinas(db, TODAY), 'anjaneya', 'lake', id)).toBeUndefined();
    deletePradakshina(db, id);
    expect(db.select().from(pradakshinaLogs).all()).toEqual([]);
  });
});
