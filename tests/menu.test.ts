import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getHall } from '@/features/hall/today';
import { changeSendSettings, getMenu, isSent, markSent } from '@/features/meals/plan/menu';
import { planWeek, saveChoice } from '@/features/meals/plan/plans';
import { saveLike } from '@/features/meals/preferences';
import { seedMeals } from '@/features/meals/seed';
import { planReminders } from '@/features/reminders/plan';
import { timeOn } from '@/shared/lib/dates';

import { createTestDb } from './db';

vi.mock('@/shared/alarms/device', () => ({ isSupported: false }));

const WEEK = '2026-12-28';
const THU = '2026-12-31';
const FRI = '2027-01-01';
const SUN = '2027-01-03';
let db: ReturnType<typeof createTestDb>;
const at = (day: string, hour: number) => timeOn(day, hour * 60);
const reminders = (now: number) =>
  planReminders(db, now).filter((r) => r.id.startsWith('meals:'));
const change = (slotId: string, choice: Parameters<typeof saveChoice>[2]) =>
  saveChoice(db, { week: WEEK, weekday: 3, slotId, scope: 'week' }, choice);

beforeEach(() => {
  db = createTestDb();
  seedMeals(db);
});
const plan = () => {
  for (const id of ['rajma', 'chole', 'dal-tadka']) {
    saveLike(db, 'lunch', { kind: 'curry', id }, ['rice']);
  }
  planWeek(db, WEEK, 'nonveg', () => 0.5);
};

describe('the meals to send', () => {
  it('has what is decided, and names the main meals that aren’t', () => {
    expect(getMenu(db, THU).meals).toEqual([]);
    plan();
    const menu = getMenu(db, THU);
    expect(menu.meals.map((m) => m.slotId)).toEqual(['lunch', 'dinner']);
    expect(menu.meals[1].sameAsLunch).toBe(true);
    expect(menu.missing).toEqual(['Breakfast']);
  });

  it('counts nobody cooking as decided', () => {
    plan();
    change('dinner', { off: 'out' });
    expect(getMenu(db, THU).meals[1]).toMatchObject({ slotId: 'dinner', off: 'out', meal: null });
  });

  it('is offered in the hall in the morning, until it is sent', () => {
    expect(getHall(db, at(THU, 8)).send).toBe(false);
    plan();
    expect(getHall(db, at(THU, 8)).send).toBe(true);
    expect(getHall(db, at(THU, 12)).send).toBe(false);
    markSent(db, THU, THU);
    expect(getHall(db, at(THU, 8)).send).toBe(false);
    expect(getHall(db, at(FRI, 8)).send).toBe(true);
    changeSendSettings(db, { remind: false });
    expect(getHall(db, at(FRI, 8)).send).toBe(false);
  });

  it('reminds on mornings with something planned, and not once sent', () => {
    expect(reminders(at(THU, 5))).toEqual([]);
    plan();
    expect(reminders(at(THU, 5))[0]).toMatchObject({ id: `meals:${THU}`, at: at(THU, 7) });
    expect(reminders(at(THU, 5))).toHaveLength(14);
    // The night before, tomorrow's can go already. Today's stays sent too.
    markSent(db, THU, THU);
    markSent(db, FRI, THU);
    expect([THU, FRI].map((d) => isSent(db, d))).toEqual([true, true]);
    expect(reminders(at(THU, 5))[0].id).toBe('meals:2027-01-02');
    // Days gone by aren't kept.
    markSent(db, SUN, SUN);
    expect([THU, FRI, SUN].map((d) => isSent(db, d))).toEqual([false, false, true]);
    changeSendSettings(db, { remind: false });
    expect(reminders(at(THU, 5))).toEqual([]);
  });

  it('never puts the meal in the notification', () => {
    plan();
    const [first] = reminders(at(THU, 5));
    expect(`${first.title} ${first.body}`).toBe(
      'Send today’s meals to your family The picture is ready',
    );
  });
});
