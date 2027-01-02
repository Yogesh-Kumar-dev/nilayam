import { beforeEach, describe, expect, it, vi } from 'vitest';

import { deleteOccasion, getOccasions, saveOccasion } from '@/features/devotion/occasions';
import { getFacts } from '@/features/diary/facts';
import {
  findEntries,
  getEverything,
  getIdeas,
  getPage,
  getPhoto,
  getWritten,
  longAgo,
  savePhoto,
  saveWords,
} from '@/features/diary/pages';
import { finishChore, saveChore } from '@/features/household/chores';
import { addEntry, saveThing } from '@/features/household/things';
import {
  comeHome,
  crossOff,
  getNote,
  goOut,
  unpackFree,
  writeItem,
} from '@/features/shopping/notes';
import { timeOn } from '@/shared/lib/dates';
import { setCooks } from '@/shared/profile/cook';
import { keepPast } from '@/features/meals/plan/keep';
import { saveChoice, startEmpty } from '@/features/meals/plan/plans';
import { seedMeals } from '@/features/meals/seed';
import type { MedicineInput } from '@/features/health/medicines';
import { saveWithStock } from '@/features/health/stock';

import { createTestDb } from './db';

vi.mock('react-native', () => ({}));

const TODAY = '2027-01-02';
const FRIDAY = '2026-12-18';
const MEDICINE: MedicineInput = {
  name: 'Thyroid',
  dose: '1 tablet',
  issueId: null,
  food: 'before',
  startsOn: TODAY,
  endsOn: null,
  daysMask: 127,
  remind: true,
  times: [390],
};
let db: ReturnType<typeof createTestDb>;
beforeEach(() => {
  db = createTestDb();
});
const on = (day: string) => getFacts(db, day, day, TODAY).map((f) => [f.kind, f.what, f.line]);

describe('a page', () => {
  it('is kept while there is something on it, and is gone when there is not', () => {
    saveWords(db, FRIDAY, 'The tap was leaking. ');
    expect(getPage(db, FRIDAY)?.words).toBe('The tap was leaking. ');
    savePhoto(db, FRIDAY, { data: 'whole', thumb: 'small' });
    saveWords(db, FRIDAY, '  ');
    expect(getPage(db, FRIDAY)).toMatchObject({ words: '', thumb: 'small' });
    expect(getPhoto(db, FRIDAY)).toBe('whole');
    savePhoto(db, FRIDAY, null);
    expect(getPage(db, FRIDAY)).toBeUndefined();
    expect(getPhoto(db, FRIDAY)).toBeUndefined();
    saveWords(db, TODAY, 'x');
    savePhoto(db, TODAY, { data: 'a', thumb: 'b' });
    savePhoto(db, TODAY, null);
    expect(getWritten(db, '2026-12-01', TODAY).map((w) => w.day)).toEqual([TODAY]);
  });
});

describe('what is known about a day', () => {
  const curdRice = { dishIds: ['curd-rice'], mainId: null, extraIds: [] };
  const rajma = { dishIds: ['rice'], mainId: 'rajma', extraIds: [] };

  it('says what was cooked, with a dinner like lunch only once', () => {
    seedMeals(db);
    const W = '2026-12-28';
    startEmpty(db, W);
    const at = (weekday: number, slotId: string) =>
      ({ week: W, weekday, slotId, scope: 'week' }) as const;
    saveChoice(db, at(4, 'lunch'), { meal: rajma });
    saveChoice(db, at(5, 'lunch'), { meal: curdRice });
    saveChoice(db, at(3, 'lunch'), { off: 'fasting' });
    keepPast(db, TODAY, 'nonveg');
    const [[kind, what, line]] = on('2027-01-01');
    expect([kind, line]).toEqual(['meal', 'Cooked']);
    expect(what).toBe('రాజ్మా, అన్నం');
    // Found by its name in English too.
    expect(findEntries(getEverything(db, TODAY), 'rajma')).toHaveLength(1);
    expect(on(TODAY)).toMatchObject([['meal', expect.any(String), 'On the menu']]);
    // Why nobody cooked is nobody's business later.
    expect(on('2026-12-31')).toEqual([]);
    expect(on('2027-01-03')).toEqual([]);
    setCooks(db, false);
    expect(on('2027-01-01')).toEqual([]);
  });

  it('says what was bought, without medicines or amounts', () => {
    const NOW = timeOn(TODAY, 600);
    const medicineId = saveWithStock(
      db,
      MEDICINE,
      { amount: 2, guess: false, pack: 120, each: 1, daysBefore: 2 },
      NOW,
    );
    let id = writeItem(db, undefined, 'Milk')!;
    id = writeItem(db, id, 'Flowers')!;
    writeItem(db, id, 'Thyroid', medicineId);
    writeItem(db, id, 'Camphor');
    goOut(db, id, NOW);
    for (const i of getNote(db, id)!.items) if (i.name !== 'Camphor') crossOff(db, i.id, true);
    comeHome(db, id);
    expect(on(TODAY)).toEqual([]);
    unpackFree(db, id, NOW);
    expect(on(TODAY)).toEqual([['bought', 'Milk and Flowers', 'Bought']]);
    expect(JSON.stringify(getEverything(db, TODAY))).not.toMatch(/thyroid/i);
  });

  it('puts a chore on the day it was done, and work under its thing', () => {
    const scooter = saveThing(
      db,
      { kind: 'vehicle', picture: 'scooter', name: 'Scooter', insideId: null },
      [],
      [],
    );
    saveChore(db, {
      name: 'Change the gas cylinder',
      startsOn: FRIDAY,
      minuteOfDay: 540,
      unit: 'day',
      every: 7,
      minutes: 10,
      ring: 'alarm',
      thingId: null,
    });
    finishChore(db, 1, FRIDAY, 'done', timeOn('2026-12-19', 1439));
    addEntry(db, scooter, { name: 'Serviced', day: FRIDAY, cost: 90_000, kind: null, note: '' });
    expect(on(FRIDAY)).toEqual([['thing', 'Serviced', 'For Scooter']]);
    expect(on('2026-12-19')).toEqual([['chore', 'Change the gas cylinder', 'Chore done']]);
  });

  it('keeps a festival on its old day when it moves to the next one', () => {
    const sankranti = (day: string) => ({
      name: 'Sankranti',
      day,
      minuteOfDay: null,
      notices: 0,
      note: '',
    });
    saveOccasion(db, sankranti('2026-01-14'));
    const [{ id }] = getOccasions(db);
    expect(on('2026-01-14')).toEqual([['festival', 'Sankranti', 'In Devotion']]);
    saveOccasion(db, sankranti('2027-01-15'), id, TODAY);
    // Changed again before it comes, which leaves nothing behind.
    saveOccasion(db, sankranti('2027-01-14'), id, TODAY);
    expect(on('2026-01-14')).toEqual([['festival', 'Sankranti', 'In Devotion']]);
    deleteOccasion(db, id, '2027-01-20');
    expect(getFacts(db, '2000-01-01', '2027-01-20', '2027-01-20').map((f) => f.day)).toEqual([
      '2027-01-14',
      '2026-01-14',
    ]);
  });
});

describe('when something happened', () => {
  it('finds every time, latest first, however it is spelt', () => {
    saveWords(db, FRIDAY, 'The plumber put in\na new tap');
    saveWords(db, '2026-08-20', 'Plumber cleared the drain, and we had dosha');
    const all = getEverything(db, TODAY);
    const days = (query: string) => findEntries(all, query).map((e) => e.day);
    expect(days('plumber')).toEqual([FRIDAY, '2026-08-20']);
    expect(days('plumber drain')).toEqual(['2026-08-20']);
    expect(days('dosa')).toEqual(['2026-08-20']);
    expect(days('ap')).toEqual([]);
    expect(days('  ')).toEqual([]);
    expect(all[0].what).toBe('The plumber put in a new tap');
    expect(getIdeas(all)).toEqual([]);
    // Only the part that was looked for.
    expect(findEntries(all, 'tap')[0].what).toBe('a new tap');
    const id = writeItem(db, writeItem(db, undefined, 'Milk'), 'Gas lighter')!;
    goOut(db, id, timeOn(TODAY, 600));
    getNote(db, id)!.items.forEach((i) => crossOff(db, i.id, true));
    comeHome(db, id);
    unpackFree(db, id, timeOn(TODAY, 600));
    expect(findEntries(getEverything(db, TODAY), 'gas')[0].what).toBe('Gas lighter');
  });

  it('says how long ago in words', () => {
    expect(
      [TODAY, '2027-01-01', FRIDAY, '2026-08-20', '2024-01-02'].map((d) => longAgo(d, TODAY)),
    ).toEqual(['Today', 'Yesterday', '15 days ago', '4 months ago', '3 years ago']);
  });
});
