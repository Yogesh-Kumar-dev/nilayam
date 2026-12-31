import { beforeEach, describe, expect, it, vi } from 'vitest';

import { planWidget } from '@/features/hall/home-screen';
import { countGlasses, drinkGlass } from '@/features/health/water';
import { saveMedicine } from '@/features/health/medicines';
import { planWeek, saveChoice } from '@/features/meals/plan/plans';
import { saveLike } from '@/features/meals/preferences';
import { seedMeals } from '@/features/meals/seed';
import { applyAnswer } from '@/features/reminders/sync';
import { timeOn } from '@/shared/lib/dates';

import { createTestDb } from './db';

vi.mock('@/shared/alarms/device', () => ({ isSupported: true }));
vi.mock('@/shared/notifications/device', () => ({}));

const THU = '2026-12-31';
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
  planWeek(db, '2026-12-28', 'nonveg', () => 0.5);
};
const lineAt = (time: number, now = at(9)) =>
  planWidget(db, now).findLast((v) => v.from <= time)!.lines[0].text;

describe('the home screen widget', () => {
  it('asks for a plan in a new home, and has no button nobody asked for', () => {
    const [first] = planWidget(db, at(9));
    expect(first.lines[0].text).toBe('Plan your week’s meals');
    expect(first.foot).toBeUndefined();
  });

  it('moves on to the next meal by itself, then says it needs opening', () => {
    planMeals();
    expect(lineAt(at(12))).toMatch(/^Lunch, /);
    expect(lineAt(at(18))).toMatch(/^Dinner, /);
    expect(lineAt(at(12, '2027-01-05'))).toBe('Open Nilayam');
    const starts = planWidget(db, at(9)).map((v) => v.from);
    expect(starts).toEqual([...new Set(starts)].sort((a, b) => a - b));
  });

  it('says when nobody is cooking', () => {
    planMeals();
    saveChoice(
      db,
      { week: '2026-12-28', weekday: 3, slotId: 'lunch', scope: 'week' },
      { off: 'fasting' },
    );
    expect(
      planWidget(db, at(9)).find((v) => v.lines[0].text.startsWith('Lunch'))?.lines[2].text,
    ).toBe('Fasting');
  });

  it('counts a glass once, on the day it was tapped', () => {
    drinkGlass(db, THU, at(8), 'first');
    const { foot } = planWidget(db, at(9))[0];
    expect(foot?.counts[0]).toMatch(/^1 of /);
    expect(foot?.counts[1]).toMatch(/^2 of /);
    const answer = { id: `${foot!.id}:${at(9)}`, action: foot!.answer, at: at(9) };
    applyAnswer(db, answer as Parameters<typeof applyAnswer>[1]);
    applyAnswer(db, answer as Parameters<typeof applyAnswer>[1]);
    expect(countGlasses(db, THU)).toBe(2);
    const tomorrow = planWidget(db, at(9)).find((v) => v.from >= at(0, '2027-01-01'))!;
    expect(tomorrow.foot?.counts[0]).toMatch(/^0 of /);
    expect(tomorrow.foot?.id).not.toBe(foot?.id);
  });

  it('never shows medicines', () => {
    planMeals();
    saveMedicine(db, {
      name: 'Calpol',
      dose: '1 tablet',
      times: [13 * 60],
      food: 'any',
      startsOn: '2026-12-01',
      endsOn: null,
      daysMask: 127,
      issueId: null,
      remind: true,
    });
    expect(JSON.stringify(planWidget(db, at(9)))).not.toMatch(/medicine|calpol/i);
  });
});
