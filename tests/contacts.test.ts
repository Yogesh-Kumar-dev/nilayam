import { beforeEach, describe, expect, it, vi } from 'vitest';

import { saveIssue } from '@/features/health/issues';
import {
  deleteContact,
  findByNumber,
  getContact,
  getContacts,
  getContactsFor,
  getContactsForIssue,
  getLinks,
  readPlace,
  sameNumber,
  saveContact,
  toMessage,
  writePlace,
  type ContactInput,
} from '@/features/household/contacts';
import { getSpecialDates, saveSpecialDate } from '@/features/household/dates';
import { faceOf, guessGroup, guessRole } from '@/features/household/roles';
import { deleteThing, saveThing } from '@/features/household/things';

import { createTestDb } from './db';

vi.mock('react-native', () => ({ Linking: {}, Platform: { OS: 'android' }, Share: {} }));

const contact = (o: Partial<ContactInput> = {}): ContactInput => ({
  group: 'help',
  name: ' Ramesh ',
  role: 'Plumber',
  address: '',
  mapLink: null,
  note: '',
  phones: [{ label: 'Mobile', number: ' +91 98765 01234 ' }],
  thingIds: [],
  issueIds: [],
  ...o,
});

let db: ReturnType<typeof createTestDb>;
beforeEach(() => {
  db = createTestDb();
});

describe('contacts', () => {
  it('keep every number that was filled in', () => {
    const id = saveContact(db, contact({
      phones: [{ label: 'Mobile', number: '1' }, { label: '', number: '2' }, { label: 'Home', number: ' ' }],
    }));
    expect(getContact(db, id)).toMatchObject({
      name: 'Ramesh',
      phones: [{ label: 'Mobile', number: '1' }, { label: 'Phone', number: '2' }],
    });
    saveContact(db, contact({ phones: [] }), id);
    expect(getContact(db, id)?.phones).toEqual([]);
    expect(getContacts(db)).toHaveLength(1);
  });

  it('are linked to things and health issues, and outlive them', () => {
    const thingId = saveThing(db, { kind: 'appliance', picture: 'purifier', name: 'RO', insideId: null }, [], []);
    const issueId = saveIssue(db, {
      name: 'Fever', kind: 'short', startedOn: null, endedOn: null, note: '', avoidAction: 'hide', avoids: [],
    });
    const id = saveContact(db, contact({ thingIds: [thingId], issueIds: [issueId] }));
    expect(getContactsFor(db, thingId).map((c) => c.id)).toEqual([id]);
    expect(getContactsForIssue(db, issueId).map((c) => c.id)).toEqual([id]);
    deleteThing(db, thingId);
    expect(getLinks(db, id)).toEqual({ things: [], issues: [{ id: issueId, name: 'Fever' }] });
  });

  it('leave a birthday behind when deleted', () => {
    const id = saveContact(db, contact({ group: 'people' }));
    saveSpecialDate(db, {
      name: 'Ramesh', kind: 'birthday', month: 1, day: 2, year: null, notices: 1, minuteOfDay: 540, contactId: id,
    });
    deleteContact(db, id);
    expect(getSpecialDates(db)[0]).toMatchObject({ name: 'Ramesh', contactId: null });
  });

  it('are recognised by number, however it is written', () => {
    saveContact(db, contact());
    expect(sameNumber('+91 98765-01234', '09876501234')).toBe(true);
    expect(sameNumber('', '')).toBe(false);
    expect(findByNumber(getContacts(db), '9876501234')?.name).toBe('Ramesh');
    expect(findByNumber(getContacts(db), '')).toBeUndefined();
  });
});

describe('a place', () => {
  it('is split into its address and link', () => {
    expect(readPlace('City Hospital\n12 MG Road\nhttps://maps.app.goo.gl/abc')).toEqual({
      address: 'City Hospital, 12 MG Road',
      mapLink: 'https://maps.app.goo.gl/abc',
    });
    expect(readPlace(' 12 MG Road ')).toEqual({ address: '12 MG Road', mapLink: null });
    expect(readPlace('javascript:alert(1)').mapLink).toBeNull();
    expect(readPlace(writePlace({ address: 'A', mapLink: 'https://b.c' }))).toEqual({ address: 'A', mapLink: 'https://b.c' });
  });
});

describe('what is sent', () => {
  const sent = (o: Partial<ContactInput>) => toMessage(getContact(db, saveContact(db, contact(o)))!);
  it('leaves a private note out, but says how to find a place', () => {
    expect(sent({ note: 'Charges too much' })).toBe('Ramesh, Plumber\n+91 98765 01234');
    expect(
      sent({ group: 'places', name: 'Our flat', role: 'Home', phones: [], address: '12 MG Road', note: 'Blue gate' }),
    ).toBe('Our flat\n12 MG Road\nBlue gate\nhttps://www.google.com/maps/search/?api=1&query=12%20MG%20Road');
  });
});

describe('faces', () => {
  it('come from what someone does, then from their name', () => {
    expect(guessRole('Ramesh plumber')).toBe('Plumber');
    expect(guessGroup('Dr. Meera')).toBe('health');
    expect(guessGroup('Asha')).toBeNull();
    expect(faceOf({ group: 'people', name: 'asha bank', role: '' })).toMatchObject({ letter: 'A' });
    expect(faceOf({ group: 'help', name: 'Sunrise Electricals', role: '' })).toHaveProperty('icon');
  });
});
