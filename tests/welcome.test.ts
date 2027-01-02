import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getFamilyName } from '@/features/family/family-name';
import { ensureYou, getFamily } from '@/features/family/people';
import { planWidget, setUpShortcuts } from '@/features/hall/home-screen';
import { getHall } from '@/features/hall/today';
import { getWeek, planWeek } from '@/features/meals/plan/plans';
import { saveLike } from '@/features/meals/preferences';
import { seedMeals } from '@/features/meals/seed';
import { planReminders } from '@/features/reminders/plan';
import { moveIn } from '@/features/welcome/move-in';
import { timeOn } from '@/shared/lib/dates';
import { getCooks, setCooks } from '@/shared/profile/cook';
import { isNew, startWelcome } from '@/shared/profile/welcome';

import { createTestDb } from './db';

const phone = vi.hoisted(() => ({ shortcuts: [] as string[][] }));
vi.mock('react-native', () => ({ Linking: {}, Platform: { OS: 'android' }, Share: {} }));
vi.mock('@/shared/alarms/device', () => ({ isSupported: false }));
vi.mock('@/shared/home/device', () => ({
  isWidgetUsed: () => false,
  setWidget: async () => {},
  setShortcuts: async (all: { id: string }[]) => void phone.shortcuts.push(all.map((s) => s.id)),
}));

const WEEK = '2026-12-28';
const MORNING = timeOn('2026-12-31', 360);
let db: ReturnType<typeof createTestDb>;
beforeEach(() => {
  db = createTestDb();
  seedMeals(db);
});
const plan = () => {
  saveLike(db, 'lunch', { kind: 'curry', id: 'rajma' }, ['rice']);
  planWeek(db, WEEK, 'nonveg', () => 0.5);
};

describe('the first time', () => {
  it('asks only in a new home, and once', () => {
    // As in an older Nilayam, or a restored backup.
    expect([isNew(db), getCooks(db)]).toEqual([false, true]);
    startWelcome(db);
    expect(isNew(db)).toBe(true);
    moveIn(db, { name: '  Yogesh  Kumar ', family: ' Bezawada ', cooks: false });
    expect([isNew(db), getCooks(db)]).toEqual([false, false]);
    expect(getFamily(db).you?.name).toBe('Yogesh Kumar');
    expect(getFamilyName(db)).toBe('Bezawada');
  });

  it('keeps one you, however often it is answered', () => {
    const you = ensureYou(db);
    moveIn(db, { name: 'A', family: 'B', cooks: true });
    moveIn(db, { name: 'C', family: 'D', cooks: true });
    expect(getFamily(db).people.map((p) => [p.id, p.name])).toEqual([[you, 'C']]);
  });
});

describe('someone who doesn’t cook', () => {
  it('sees no meals anywhere, and has them all back later', () => {
    plan();
    const before = getWeek(db, WEEK, 'nonveg').places;
    const meals = () => planReminders(db, MORNING).filter((r) => r.id.startsWith('meals:')).length;
    expect(getHall(db, MORNING)).toMatchObject({ send: true });
    expect(meals()).toBeGreaterThan(0);

    setCooks(db, false);
    expect(getHall(db, MORNING)).toMatchObject({ meal: null, send: false });
    expect(meals()).toBe(0);
    const views = planWidget(db, MORNING);
    expect(views.every((v) => !v.url.includes('meals'))).toBe(true);
    expect(JSON.stringify(views)).not.toMatch(/Lunch|Dinner|week’s meals/);

    setCooks(db, true);
    expect(getHall(db, MORNING)).toMatchObject({ send: true });
    expect(getWeek(db, WEEK, 'nonveg').places).toEqual(before);
  });

  it('has no meals on the app’s icon, which changes only with the answer', async () => {
    await setUpShortcuts(db);
    await setUpShortcuts(db);
    setCooks(db, false);
    await setUpShortcuts(db);
    expect(phone.shortcuts).toEqual([
      ['expense', 'water', 'meals', 'shopping'],
      ['expense', 'water', 'shopping'],
    ]);
  });
});
