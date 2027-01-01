import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  getHealth,
  getHelpers,
  getSchool,
  saveDetails,
  setHelpers,
  toHealthMessage,
} from '@/features/family/details';
import { callFamily, getFamilyName, setFamilyName } from '@/features/family/family-name';
import { usualLinks } from '@/features/family/kin';
import {
  ago,
  checkNote,
  endNote,
  getNote,
  getNotePhoto,
  getNotes,
  saveNote,
  toAsk,
  tooSmall,
  type NoteInput,
} from '@/features/family/notes';
import {
  bracketOf,
  deletePerson,
  ensureYou,
  getFamily,
  getPerson,
  getTies,
  moveTo,
  savePerson,
  tryOut,
  type PersonInput,
} from '@/features/family/people';
import { getSocials, linkOf, saveSocials, shownAs } from '@/features/family/socials';
import { getContact, saveContact, savePhones } from '@/features/household/contacts';
import { getSpecialDates, getUpcoming } from '@/features/household/dates';
import { planReminders } from '@/features/reminders/plan';
import { timeOn } from '@/shared/lib/dates';
import { whatsappNumber } from '@/shared/lib/open';

import { createTestDb } from './db';

vi.mock('react-native', () => ({ Linking: {}, Platform: { OS: 'android' }, Share: {} }));
vi.mock('@/shared/alarms/device', () => ({ isSupported: true }));

const TODAY = '2027-01-12';
const input = (o: Partial<PersonInput> = {}): PersonInput => ({
  name: 'Arjun',
  calls: '',
  gender: 'm',
  photo: null,
  passed: false,
  passedYear: null,
  birthday: null,
  remembered: null,
  ...o,
});
const none = { parents: [], children: [], partners: [], siblings: [] };
const note = (o: Partial<NoteInput> = {}): NoteInput => ({
  kind: 'into',
  label: '',
  title: 'Football',
  detail: '',
  day: '2026-06-01',
  forBirthday: false,
  ...o,
});
let db: ReturnType<typeof createTestDb>;
let you: number;
const add = (
  relation: Parameters<typeof usualLinks>[1],
  of: number,
  o: Partial<PersonInput> = {},
) => {
  const gender = ['son', 'husband', 'father', 'brother'].includes(relation) ? 'm' : 'f';
  return savePerson(db, input({ gender, ...o }), usualLinks(getFamily(db).kin, relation, of));
};
beforeEach(() => {
  db = createTestDb();
  you = ensureYou(db);
});

describe('the family', () => {
  it('finds everyone’s place as they are added', () => {
    expect(ensureYou(db)).toBe(you);
    const son = add('son', you);
    const wife = add('wife', you, { name: 'Anitha' });
    const father = add('father', you, { name: 'Venkat', calls: 'Nanna' });
    const uncle = add('brother', father, { name: 'Ramana' });
    const { people, kin } = getFamily(db);
    expect(kin.parents(son).sort()).toEqual([you, wife].sort());
    expect(Object.fromEntries(people.map((p) => [p.name, p.relation]))).toEqual({
      You: 'you',
      Arjun: 'son',
      Anitha: 'wife',
      Venkat: 'father',
      Ramana: 'uncle',
    });
    expect([father, uncle].map((id) => bracketOf(getPerson(db, id)!))).toEqual(['Nanna', 'uncle']);
    // A grandfather added later belongs to both brothers.
    const grandfather = add('father', father);
    expect(getPerson(db, uncle)?.relation).toBe('uncle');
    expect(getFamily(db).kin.children(grandfather).sort()).toEqual([father, uncle].sort());
  });
  it('has one name for the house', () => {
    expect(callFamily(getFamilyName(db))).toBe('The family house');
    setFamilyName(db, '  Rao ');
    expect(callFamily(getFamilyName(db))).toBe('Rao Nilayam');
    expect(['Rao Family', 'Sri Nilayam', 'రావు'].map(callFamily)).toEqual([
      'Rao Family',
      'Sri Nilayam',
      'రావు నిలయం',
    ]);
    setFamilyName(db, '');
    expect(getFamilyName(db)).toBe('');
  });
  it('never lets someone be their own grandparent', () => {
    const father = add('father', you);
    savePerson(db, input(), { ...getTies(getFamily(db), father), parents: [you] }, father);
    expect(getFamily(db).kin.parents(father)).toEqual([]);
  });
  it('lets a wrong relation be put right without losing anyone', () => {
    const wife = add('wife', you, { name: 'Anitha' });
    const child = add('son', you, { name: 'Diya' });
    const grandchild = add('son', child, { name: 'Ravi' });
    const change = (id: number, ...to: [Parameters<typeof moveTo>[2], number]) => {
      const family = getFamily(db);
      const gender = ['son', 'husband', 'father', 'brother'].includes(to[0]) ? 'm' : 'f';
      const ties = moveTo(family, id, ...to);
      const word = tryOut(family, id, ties, gender);
      savePerson(db, input({ name: getPerson(db, id)!.name, gender }), ties, id);
      expect(getPerson(db, id)?.relation).toBe(word);
      return word;
    };
    expect(change(child, 'daughter', you)).toBe('daughter');
    expect(getFamily(db).kin.parents(child).sort()).toEqual([you, wife].sort());
    // She was a sister all along, and her own child comes with her.
    expect(change(child, 'sister', you)).toBe('sister');
    expect(getPerson(db, grandchild)?.relation).toBe('nephew');
    // Even from above you to below you.
    const father = add('father', you, { name: 'Venkat' });
    expect(change(father, 'son', you)).toBe('son');
    expect(getFamily(db).kin.parents(you)).toEqual([]);
    // Someone further away is put right by way of the person in between.
    const uncle = add('brother', add('father', you), { name: 'Ramana' });
    expect(change(uncle, 'sister', getFamily(db).kin.parents(you)[0])).toBe('aunt');
  });
  it('keeps the birthday and its reminders, and follows a new name', () => {
    const id = add('son', you, { birthday: { month: 3, day: 14, year: 2017 } });
    expect(getUpcoming(db, TODAY)[0]).toMatchObject({
      name: 'Arjun',
      contactId: id,
      on: '2027-03-14',
    });
    savePerson(
      db,
      input({ name: 'Arjun Rao', birthday: { month: 3, day: 15, year: 2017 } }),
      null,
      id,
    );
    expect(getSpecialDates(db)).toHaveLength(1);
    expect(getSpecialDates(db)[0]).toMatchObject({ name: 'Arjun Rao', day: 15, notices: 1 });
    deletePerson(db, id);
    expect(getSpecialDates(db)).toEqual([]);
  });
  it('remembers quietly', () => {
    add('father', you, {
      name: 'Venkat',
      passed: true,
      passedYear: 2019,
      birthday: { month: 1, day: 20, year: 1938 },
      remembered: { month: 5, day: 8 },
    });
    expect(getUpcoming(db, TODAY).map((d) => [d.kind, d.year])).toEqual([
      ['birthday', null],
      ['remembrance', null],
    ]);
    const titles = planReminders(db, timeOn(TODAY, 0)).map((r) => `${r.title}|${r.body}`);
    expect(titles).toEqual(['Venkat’s birthday is today|', 'Remembering Venkat today|']);
  });
  it('takes in someone who was only a contact, with their number', () => {
    const id = saveContact(db, {
      group: 'people',
      name: 'Kiran',
      role: 'Family',
      address: 'Mysore',
      mapLink: null,
      note: '',
      phones: [{ label: 'Mobile', number: '98765 01234' }],
      thingIds: [],
      issueIds: [],
    });
    savePerson(db, input({ name: 'Kiran' }), usualLinks(getFamily(db).kin, 'brother', you), id);
    expect(getPerson(db, id)).toMatchObject({
      relation: 'brother',
      address: 'Mysore',
      phones: [{ number: '98765 01234' }],
    });
  });
});

describe('notes', () => {
  it('ask about the oldest interest, and stop once answered', () => {
    const id = add('son', you);
    const old = saveNote(db, id, note(), '2026-09-01');
    saveNote(db, id, note({ title: 'Chess' }), '2026-12-20');
    expect(toAsk(getNotes(db, id), TODAY)?.id).toBe(old);
    checkNote(db, old, TODAY);
    expect(toAsk(getNotes(db, id), TODAY)).toBeUndefined();
    endNote(db, old, TODAY);
    expect(toAsk(getNotes(db, id), '2028-01-01')?.title).toBe('Chess');
  });
  it('say when a child may have grown, and never an adult', () => {
    const id = add('son', you);
    saveNote(
      db,
      id,
      note({ kind: 'size', label: 'Shoes', title: 'UK 3', day: '2026-08-10' }),
      TODAY,
    );
    saveNote(db, id, note({ kind: 'size', label: 'Shirt', title: '10', day: '2026-12-10' }), TODAY);
    const notes = getNotes(db, id);
    expect(tooSmall(notes, 2017, TODAY).map((n) => n.label)).toEqual(['Shoes']);
    expect([tooSmall(notes, 1980, TODAY), tooSmall(notes, null, TODAY)]).toEqual([[], []]);
    expect([ago('2026-08-10', TODAY), ago('2027-01-11', TODAY), ago('2021-06-12', TODAY)]).toEqual([
      '5 months ago',
      'yesterday',
      '5 years ago',
    ]);
  });
  it('keep whole photos out of lists', () => {
    const id = add('son', you);
    const n = saveNote(db, id, note({ kind: 'moment' }), TODAY, undefined, {
      data: 'big',
      thumb: 'small',
    });
    expect(JSON.stringify(getNotes(db, id))).not.toContain('big');
    saveNote(db, id, note({ kind: 'moment', title: 'New name' }), TODAY, n);
    expect([getNote(db, n)?.thumb, getNotePhoto(db, n)]).toEqual(['small', 'big']);
    saveNote(db, id, note({ kind: 'moment' }), TODAY, n, null);
    expect([getNote(db, n)?.thumb, getNotePhoto(db, n)]).toEqual([null, undefined]);
  });
  it('bring up gift ideas in time to buy them', () => {
    const id = add('son', you, { birthday: { month: 3, day: 14, year: 2017 } });
    const gift = saveNote(db, id, note({ kind: 'gift', forBirthday: true }), TODAY);
    saveNote(db, id, note({ kind: 'gift', forBirthday: true }), TODAY);
    saveNote(db, id, note({ kind: 'gift' }), TODAY);
    const plan = () => planReminders(db, timeOn(TODAY, 0)).filter((r) => r.id.startsWith('gift'));
    expect(plan()).toMatchObject([
      {
        title: 'Arjun’s birthday is in two weeks',
        body: 'You have 2 gift ideas',
        at: timeOn('2027-02-28', 540),
      },
    ]);
    endNote(db, gift, TODAY);
    expect(plan()[0].body).toBe('You have a gift idea');
  });
});

describe('what is behind the lock', () => {
  it('never comes with the page', () => {
    const id = add('son', you);
    const doctor = saveContact(db, {
      group: 'health',
      name: 'Dr. Meera',
      role: '',
      address: '',
      mapLink: null,
      note: '',
      phones: [{ label: 'Clinic', number: '1' }],
      thingIds: [],
      issueIds: [],
    });
    saveDetails(db, id, { allergies: ' Peanuts ', reaction: 'Rash', blood: 'B+' });
    saveDetails(db, id, { className: '4 B' });
    setHelpers(db, id, 'doctor', [doctor]);
    expect(getSchool(db, id)).toEqual({ school: '', className: '4 B', house: '' });
    expect(JSON.stringify([getPerson(db, id), getNotes(db, id), getSchool(db, id)])).not.toContain(
      'Peanuts',
    );
    expect(toHealthMessage('Arjun', getHealth(db, id), getHelpers(db, id, 'doctor'))).toBe(
      'Arjun\nAllergies: Peanuts (Rash)\nBlood group: B+\nDoctor: Dr. Meera, 1',
    );
  });
});

describe('where to find someone', () => {
  it('reads names and links', () => {
    const open = (site: Parameters<typeof linkOf>[0]['site'], handle: string) =>
      linkOf({ site, handle });
    expect(open('instagram', '@kiran.clicks')).toBe('https://www.instagram.com/kiran.clicks');
    expect(open('instagram', 'http://instagram.com/kiran?igsh=1')).toBe(
      'https://instagram.com/kiran?igsh=1',
    );
    expect(open('facebook', 'facebook.com/kiran.kumar')).toBe('https://facebook.com/kiran.kumar');
    expect(open('facebook', 'Kiran Kumar')).toBe(
      'https://www.facebook.com/search/people/?q=Kiran%20Kumar',
    );
    expect([open('instagram', 'two words'), open('other', 'kiran'), open('x', ' ')]).toEqual([
      null,
      null,
      null,
    ]);
    expect(open('telegram', 'javascript:alert(1)')).toBe('https://t.me/javascript%3Aalert(1)');
    expect(
      shownAs({ site: 'instagram', handle: 'https://www.instagram.com/kiran.clicks/?hl=en' }),
    ).toBe('kiran.clicks');
    expect(shownAs({ site: 'other', handle: 'https://www.kiran.in/about' })).toBe('kiran.in');
  });
  it('keeps them, and which numbers have a chat', () => {
    const id = add('brother', you);
    saveSocials(db, id, [
      { site: 'instagram', handle: ' @k ' },
      { site: 'facebook', handle: ' ' },
    ]);
    savePhones(db, id, [{ label: 'Mobile', number: '98765 01234', whatsapp: true }]);
    expect(getSocials(db, id)).toEqual([{ site: 'instagram', handle: '@k' }]);
    expect(getContact(db, id)?.phones[0].whatsapp).toBe(true);
    expect(
      [
        '98765 01234',
        '+91 98765 01234',
        '098765 01234',
        '+1 (415) 555-0100',
        '0091 98765 01234',
      ].map(whatsappNumber),
    ).toEqual(['919876501234', '919876501234', '919876501234', '14155550100', '919876501234']);
  });
});
