import { beforeEach, describe, expect, it } from 'vitest';

import { describeAway, getHall, greetingAt, isQuiet } from '@/features/hall/today';
import { drinkGlass } from '@/features/health/water';
import { getDoses, markDose, saveMedicine } from '@/features/health/medicines';
import { medicines } from '@/features/health/schema';
import { saveSpecialDate } from '@/features/household/dates';
import { planWeek, saveChoice } from '@/features/meals/plan/plans';
import { saveLike } from '@/features/meals/preferences';
import { seedMeals } from '@/features/meals/seed';
import { papers } from '@/features/papers/schema';
import { timeOn } from '@/shared/lib/dates';

import { createTestDb } from './db';

const THU = '2026-12-31';
const WEEK = '2026-12-28';
const at = (hour: number, day = THU) => timeOn(day, hour * 60);
let db: ReturnType<typeof createTestDb>;

beforeEach(() => {
  db = createTestDb();
  seedMeals(db);
});
const planMeals = () => {
  for (const id of ['rajma', 'chole', 'dal-tadka']) {
    saveLike(db, 'lunch', { kind: 'curry', id }, ['rice']);
    saveLike(db, 'dinner', { kind: 'curry', id }, ['roti']);
  }
  planWeek(db, WEEK, 'nonveg', () => 0.5);
};
const mealAt = (hour: number) => {
  const { meal } = getHall(db, at(hour));
  if (!meal || meal === 'none') return meal;
  return { slot: meal.place.slotId, tomorrow: meal.tomorrow, off: meal.place.off };
};

describe('the hall', () => {
  it('is quiet in a new home', () => {
    const hall = getHall(db, at(10));
    expect(hall).toEqual({ meal: 'none', send: false, medicines: null, chores: [], water: false, shopping: [], soon: [] });
    expect(isQuiet(hall)).toBe(true);
  });

  it('shows the next meal, and tomorrow’s once today is over', () => {
    planMeals();
    // Nothing is picked for breakfast, so nobody is told it is missing.
    expect(mealAt(7)).toMatchObject({ slot: 'lunch', tomorrow: false });
    expect(mealAt(16)).toMatchObject({ slot: 'dinner', tomorrow: false });
    expect(mealAt(23)).toMatchObject({ slot: 'lunch', tomorrow: true });
  });

  it('says when nobody is cooking', () => {
    planMeals();
    saveChoice(db, { week: WEEK, weekday: 3, slotId: 'dinner', scope: 'week' }, { off: 'out' });
    expect(mealAt(16)).toMatchObject({ slot: 'dinner', off: 'out' });
  });

  it('counts medicines without naming them', () => {
    const id = saveMedicine(db, {
      name: 'Calpol',
      dose: '1 tablet',
      times: [9 * 60, 21 * 60],
      food: 'any',
      startsOn: '2026-12-01',
      endsOn: null,
      daysMask: 127,
      issueId: null,
      remind: true,
    });
    db.update(medicines).set({ createdAt: 0 }).run();
    expect(getHall(db, at(8)).medicines).toEqual({ count: 1, minute: 540, now: false });
    expect(getHall(db, at(10)).medicines).toEqual({ count: 1, minute: 540, now: true });
    expect(JSON.stringify(getHall(db, at(10)))).not.toContain('Calpol');
    const first = getDoses(db, THU).find((d) => d.medicineId === id && d.minuteOfDay === 540)!;
    markDose(db, THU, first, 600);
    expect(getHall(db, at(10)).medicines).toEqual({ count: 1, minute: 1260, now: false });
  });

  it('shows water only to those who use it', () => {
    drinkGlass(db, THU, at(9));
    expect(getHall(db, at(10)).water).toBe(true);
  });

  it('looks a week ahead, soonest first, and keeps papers private', () => {
    const date = { year: null, minuteOfDay: 540, contactId: null, notices: 1 } as const;
    saveSpecialDate(db, { ...date, name: 'Amma', kind: 'birthday', month: 1, day: 5 });
    saveSpecialDate(db, { ...date, name: 'Later', kind: 'birthday', month: 2, day: 5 });
    db.insert(papers).values({ name: 'Passport', endsOn: '2027-01-02' }).run();
    const { soon } = getHall(db, at(10));
    expect(soon.map((s) => [s.title, s.days])).toEqual([
      ['One of your papers ends', 2],
      ['Amma', 5],
    ]);
    expect(JSON.stringify(soon)).not.toContain('Passport');
  });

  it('words the time', () => {
    expect([-2, 0, 1, 5].map((n) => describeAway(n, THU))).toEqual([
      '2 days late',
      'Today',
      'Tomorrow',
      'In 5 days',
    ]);
    expect([2, 9, 13, 20].map((h) => greetingAt(h * 60))).toEqual([
      'Good evening',
      'Good morning',
      'Good afternoon',
      'Good evening',
    ]);
  });
});
