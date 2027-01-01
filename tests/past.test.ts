import { beforeEach, describe, expect, it } from 'vitest';

import { formatAgo, firstPastWeek, getLastHad, readPast } from '@/features/meals/plan/past';
import { keepPast } from '@/features/meals/plan/keep';
import type { Meal } from '@/features/meals/plan/fill';
import {
  copyWeek,
  getWeek,
  hasOwnPlan,
  planWeek,
  saveChoice,
  setRepeating,
} from '@/features/meals/plan/plans';
import { removeSlot, addSnackSlot, updateSlot } from '@/features/meals/plan/slots';
import { saveLike, saveNever } from '@/features/meals/preferences';
import { pastMeals } from '@/features/meals/schema';
import { seedMeals } from '@/features/meals/seed';

import { createTestDb } from './db';

const W1 = '2026-12-28';
const W2 = '2027-01-04';
const W3 = '2027-01-11';
const W4 = '2027-01-18';
const WED = 2;
const curdRice: Meal = { dishIds: ['curd-rice'], mainId: null, extraIds: [] };
const both: Meal = {
  dishIds: ['rice'],
  mainId: 'rajma',
  extraIds: [],
  more: [{ kind: 'curry', id: 'chole' }],
};

let db: ReturnType<typeof createTestDb>;
const keep = (today: string) => keepPast(db, today, 'nonveg');
const at = (week: string, slotId = 'lunch', weekday = WED) =>
  getWeek(db, week, 'nonveg').places.find((p) => p.weekday === weekday && p.slotId === slotId);
const week = (w: string) => getWeek(db, w, 'nonveg').places.map((p) => [p.weekday, p.slotId, p.meal]);
const wednesday = (w: string, slotId = 'lunch') => ({
  week: w,
  weekday: WED,
  slotId,
  scope: 'week' as const,
});

beforeEach(() => {
  db = createTestDb();
  seedMeals(db);
  for (const id of ['rajma', 'dal-tadka', 'palak-paneer']) {
    saveLike(db, 'lunch', { kind: 'curry', id }, ['rice']);
  }
  planWeek(db, W1, 'nonveg', () => 0.5);
});

describe('days that are over', () => {
  it('read the same once they are written down', () => {
    const before = [week(W1), week(W2)];
    keep('2027-01-09');
    expect([week(W1), week(W2)]).toEqual(before);
    expect(at(W2, 'dinner')).toMatchObject({ sameAsLunch: true });
    // Up to yesterday, which was a Friday.
    expect(readPast(db, W1, '2027-02-01').at(-1)?.weekday).toBe(4);
    const rows = db.select().from(pastMeals).all().length;
    keep('2027-01-09');
    expect(db.select().from(pastMeals).all()).toHaveLength(rows);
  });

  it('stay as they were when something changes later', () => {
    keep(W2);
    const before = week(W1);
    for (const id of ['rajma', 'dal-tadka', 'palak-paneer']) {
      saveNever(db, 'lunch', { kind: 'curry', id });
    }
    updateSlot(db, 'dinner', { enabled: false });
    planWeek(db, W1, 'nonveg');
    expect(week(W1)).toEqual(before);
    expect(at(W2)?.meal).toBeNull();
  });

  it('can be put right without changing any plan', () => {
    keep(W2);
    const usual = at(W2)?.meal;
    saveChoice(db, wednesday(W1), { meal: both });
    expect(at(W1)?.meal).toEqual(both);
    expect(at(W1, 'dinner')).toMatchObject({ meal: both, sameAsLunch: true });
    expect(at(W2)?.meal).toEqual(usual);
    expect(hasOwnPlan(db, W1)).toBe(false);
    // Out for lunch, so dinner keeps what it was.
    saveChoice(db, wednesday(W1), { off: 'out' });
    expect(at(W1)).toMatchObject({ meal: null, off: 'out' });
    expect(at(W1, 'dinner')?.meal).toEqual(both);
    saveChoice(db, wednesday(W1), { meal: curdRice });
    saveChoice(db, wednesday(W1, 'dinner'), null);
    expect(at(W1, 'dinner')).toMatchObject({ meal: curdRice, sameAsLunch: true });
  });

  it('are caught up after the app was closed, also weeks without a plan', () => {
    setRepeating(db, W1, false);
    keep('2027-01-20');
    expect(at(W1)?.meal).not.toBeNull();
    expect(at(W3)?.meal).toBeNull();
    // Planned on the Wednesday, so Monday stays as it was.
    planWeek(db, W4, 'nonveg');
    expect(at(W4, 'lunch', 0)?.meal).toBeNull();
    expect(at(W4)?.meal).not.toBeNull();
  });

  it('are undone when the date of the phone was wrong', () => {
    keep('2027-01-20');
    keep('2027-01-05');
    expect(readPast(db, '2027-01-05', '2027-02-01')).toEqual([]);
    saveChoice(db, wednesday(W2), { meal: curdRice });
    keep('2027-01-08');
    expect(at(W2)?.meal).toEqual(curdRice);
  });

  it('do nothing before anything was planned', () => {
    db = createTestDb();
    seedMeals(db);
    keep(W2);
    expect(firstPastWeek(db, W2)).toBeNull();
  });
});

describe('looking back', () => {
  it('goes to the first week, and not past it', () => {
    keep(W1);
    expect(firstPastWeek(db, W1)).toBeNull();
    keep('2026-12-30');
    expect(firstPastWeek(db, '2026-12-30')).toBeNull();
    keep(W3);
    expect(firstPastWeek(db, W3)).toBe(W1);
  });

  it('copies a week as it turned out, for one week', () => {
    addSnackSlot(db);
    saveLike(db, 'snack', { kind: 'dish', id: 'samosa' }, []);
    planWeek(db, W1, 'nonveg');
    keep(W3);
    saveChoice(db, wednesday(W1), { meal: both });
    removeSlot(db, 'snack-1');
    copyWeek(db, W1, W4);
    expect(at(W4)?.meal).toEqual(both);
    expect(at(W4, 'dinner')).toMatchObject({ meal: both, sameAsLunch: true });
    expect(at('2027-01-25')?.meal).not.toEqual(both);
    expect(hasOwnPlan(db, W4)).toBe(true);
  });

  it('knows when each dish was last had', () => {
    keep(W2);
    saveChoice(db, wednesday(W1), { meal: both });
    const last = getLastHad(db, W2);
    expect(last.get('curry:chole')).toBe('2026-12-30');
    expect(last.has('curry:gutti-vankaya')).toBe(false);
    expect(
      ['2027-01-03', '2026-12-30', '2026-12-01', '2026-10-20'].map((d) => formatAgo(d, W2)),
    ).toEqual(['Yesterday', '5 days ago', '4 weeks ago', '2 months ago']);
  });
});
