import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getDoses, getMedicines, markDose, saveMedicine, type MedicineInput } from '@/features/health/medicines';
import { dayIn, describeYears, getUpcoming, nextOn, saveSpecialDate, type SpecialDateInput } from '@/features/household/dates';
import { setBudget } from '@/features/money/money';
import { changeMoneySettings, monthOf } from '@/features/money/months';
import { planReminders } from '@/features/reminders/plan';
import { changeReminderSettings, changeWaterSettings, getReminderSettings } from '@/features/reminders/settings';
import { handleResponse, syncReminders } from '@/features/reminders/sync';
import { countGlasses, drinkGlass, undoGlass, waterTimes } from '@/features/health/water';
import { dayKey, timeOn } from '@/shared/lib/dates';
import type { Reminder } from '@/shared/notifications/types';

import { createTestDb } from './db';

const phone = vi.hoisted(() => ({
  scheduled: new Map<string, { at: number; title: string; body: string; signature: string }>(),
  dismissed: [] as string[],
  writes: 0,
  allowed: true,
  exact: true,
}));
// These cover the notification mode. Alarms have their own tests.
vi.mock('@/shared/alarms/device', () => ({ isSupported: false }));
vi.mock('@/shared/notifications/device', () => ({
  setUpNotifications: async () => {},
  getStatus: async () => ({ allowed: phone.allowed, canAsk: true, exact: phone.exact }),
  getScheduled: async () => [...phone.scheduled].map(([id, r]) => ({ id, signature: r.signature })),
  schedule: async (r: Reminder, signature: string) => {
    phone.writes++;
    phone.scheduled.set(r.id, { ...r, signature });
  },
  cancel: async (id: string) => void phone.scheduled.delete(id),
  dismiss: async (id: string) => void phone.dismissed.push(id),
}));

const WED = '2026-12-30';
const THU = '2026-12-31';
const medicine = (o: Partial<MedicineInput> = {}): MedicineInput => ({
  name: 'Medicine A',
  dose: '1 tablet',
  issueId: null,
  food: 'after',
  startsOn: WED,
  endsOn: THU,
  daysMask: 127,
  remind: true,
  times: [510, 1230],
  ...o,
});
const date = (o: Partial<SpecialDateInput> = {}): SpecialDateInput => ({
  name: 'Ravi',
  kind: 'birthday',
  month: 1,
  day: 15,
  year: 1998,
  notices: 1,
  minuteOfDay: 540,
  contactId: null,
  ...o,
});

let db: ReturnType<typeof createTestDb>;
const at = (day: string, minute: number) => {
  vi.setSystemTime(timeOn(day, minute));
};
const plan = () => planReminders(db, Date.now());
const ids = (prefix = '') => plan().map((r) => r.id).filter((id) => id.startsWith(prefix));

beforeEach(() => {
  vi.useFakeTimers();
  at(WED, 480);
  phone.scheduled.clear();
  phone.dismissed = [];
  Object.assign(phone, { writes: 0, allowed: true, exact: true });
  db = createTestDb();
  changeReminderSettings(db, { asked: true, medicines: true, medicineRing: 'notify' });
});

describe('medicine reminders', () => {
  it('come at each dose, and once more while it is waiting', () => {
    saveMedicine(db, medicine());
    expect(ids()).toEqual([
      'dose:2026-12-30:510', 'late:2026-12-30:510', 'dose:2026-12-30:1230', 'late:2026-12-30:1230',
      'dose:2026-12-31:510', 'late:2026-12-31:510', 'dose:2026-12-31:1230', 'late:2026-12-31:1230',
    ]);
    const [first, second] = plan();
    expect([first.at, second.at]).toEqual([timeOn(WED, 510), timeOn(WED, 525)]);
    changeReminderSettings(db, { again: 0 });
    expect(ids('late')).toEqual([]);
  });

  it('share one notification and keep names private unless asked', () => {
    saveMedicine(db, medicine({ times: [510] }));
    saveMedicine(db, medicine({ name: 'Medicine B', food: 'any', times: [510] }));
    expect(plan()[0]).toMatchObject({ title: 'Time for your medicines', body: '2 to take now' });
    expect(JSON.stringify(plan())).not.toContain('Medicine A');
    changeReminderSettings(db, { showNames: true });
    expect(plan()[0].body).toBe('Medicine A, 1 tablet after food\nMedicine B, 1 tablet');
  });

  it('stop for a dose that was taken or skipped, but not for its partner', () => {
    saveMedicine(db, medicine({ times: [510] }));
    saveMedicine(db, medicine({ name: 'Medicine B', times: [510] }));
    const [a, b] = getDoses(db, WED);
    markDose(db, WED, a, 480);
    expect(plan()[0]).toMatchObject({ id: 'dose:2026-12-30:510', body: '1 to take now' });
    markDose(db, WED, b, 480, 'skipped');
    expect(ids('dose:2026-12-30')).toEqual([]);
  });

  it('are off when the medicine or the setting is off', () => {
    const id = saveMedicine(db, medicine({ remind: false }));
    expect(ids()).toEqual([]);
    saveMedicine(db, medicine(), id);
    changeReminderSettings(db, { medicines: false });
    expect(ids()).toEqual([]);
  });

  it('never run out quietly', () => {
    saveMedicine(db, medicine({ endsOn: null, times: [480, 600, 720, 840, 960, 1080] }));
    const all = plan();
    expect(all.length).toBeLessThan(330);
    const renew = all.find((r) => r.id === 'renew')!;
    const last = Math.max(...all.filter((r) => r.id !== 'renew').map((r) => r.at));
    expect(dayKey(new Date(renew.at))).toBe(dayKey(new Date(last)));
    saveMedicine(db, medicine(), getMedicines(db)[0].id);
    expect(ids('renew')).toEqual([]);
  });
});

describe('dates', () => {
  it('come round every year, also on 29 February', () => {
    expect(nextOn({ month: 12, day: 30 }, WED)).toBe(WED);
    expect(nextOn({ month: 12, day: 29 }, WED)).toBe('2027-12-29');
    expect([dayIn(2027, { month: 2, day: 29 }), dayIn(2028, { month: 2, day: 29 })]).toEqual(['2027-02-28', '2028-02-29']);
    expect(describeYears('birthday', 1998, '2027-01-15')).toBe('Turns 29');
    expect(describeYears('anniversary', 2026, '2027-01-15')).toBe('1 year');
    expect(describeYears('birthday', null, '2027-01-15')).toBeNull();
  });

  it('are listed soonest first', () => {
    saveSpecialDate(db, date({ name: 'Priya', month: 6, day: 24 }));
    saveSpecialDate(db, date());
    expect(getUpcoming(db, WED).map((d) => [d.name, d.daysAway])).toEqual([['Ravi', 16], ['Priya', 176]]);
  });

  it('remind on each day chosen, and move to next year when one has passed', () => {
    saveSpecialDate(db, date({ notices: 7 }));
    expect(plan().map((r) => [r.title, dayKey(new Date(r.at))])).toEqual([
      ['Ravi’s birthday is in a week', '2027-01-08'],
      ['Ravi’s birthday is tomorrow', '2027-01-14'],
      ['Ravi’s birthday is today', '2027-01-15'],
    ]);
    at('2027-01-10', 600);
    expect(plan().map((r) => dayKey(new Date(r.at)))).toEqual(['2027-01-14', '2027-01-15', '2028-01-08']);
    changeReminderSettings(db, { dates: false });
    expect(plan()).toEqual([]);
  });
});

describe('water', () => {
  it('reminds between the hours until the goal is reached', () => {
    changeWaterSettings(db, { remind: true, goal: 2 });
    expect(waterTimes({ remind: true, ring: 'once', goal: 2, from: 540, to: 1260, everyMinutes: 180 })).toEqual([540, 720, 900, 1080, 1260]);
    expect(ids('water:2026-12-30')).toHaveLength(7);
    drinkGlass(db, WED, 1);
    drinkGlass(db, WED, 2);
    expect(ids('water:2026-12-30')).toHaveLength(0);
    expect(ids('water:2026-12-31')).toHaveLength(7);
    undoGlass(db, WED);
    expect(countGlasses(db, WED)).toBe(1);
  });
});

describe('the phone', () => {
  it('is only changed where the plan changed', async () => {
    saveMedicine(db, medicine());
    await syncReminders(db);
    expect([...phone.scheduled.keys()].sort()).toEqual(ids().sort());
    const writes = phone.writes;
    await syncReminders(db);
    expect(phone.writes).toBe(writes);
    markDose(db, WED, getDoses(db, WED)[0], 480);
    await syncReminders(db);
    expect(phone.writes).toBe(writes);
    expect(phone.scheduled.has('dose:2026-12-30:510')).toBe(false);
    expect(phone.scheduled.size).toBe(6);
    phone.exact = false;
    await syncReminders(db);
    expect(phone.writes).toBe(writes + 6);
  });

  it('gets nothing without permission', async () => {
    phone.allowed = false;
    saveMedicine(db, medicine());
    await syncReminders(db);
    expect(phone.scheduled.size).toBe(0);
  });

  it('marks every dose of that time as taken, once', async () => {
    saveMedicine(db, medicine({ times: [510] }));
    saveMedicine(db, medicine({ name: 'Medicine B', times: [510, 1230] }));
    at(WED, 512);
    const tap = { id: 'dose:2026-12-30:510', action: 'taken' } as const;
    await Promise.all([handleResponse(db, tap), handleResponse(db, tap)]);
    expect(getDoses(db, WED).map((d) => [d.name, d.outcome])).toEqual([
      ['Medicine A', 'taken'], ['Medicine B', 'taken'], ['Medicine B', null],
    ]);
    expect(phone.scheduled.has('late:2026-12-30:510')).toBe(false);
    expect(phone.dismissed).toContain('dose:2026-12-30:510');
  });

  it('keeps a snoozed dose until it is answered', async () => {
    saveMedicine(db, medicine());
    at(WED, 511);
    await handleResponse(db, { id: 'dose:2026-12-30:510', action: 'snooze' });
    await syncReminders(db);
    expect(phone.scheduled.get('snooze:2026-12-30:510')?.at).toBe(timeOn(WED, 521));
    await handleResponse(db, { id: 'late:2026-12-30:510', action: 'skip' });
    expect(getDoses(db, WED)[0].outcome).toBe('skipped');
    expect(phone.scheduled.has('snooze:2026-12-30:510')).toBe(false);
  });

  it('counts a glass from a notification once', async () => {
    changeWaterSettings(db, { remind: true });
    const tap = { id: 'water:2026-12-30:540', action: 'drank' } as const;
    await handleResponse(db, tap);
    await handleResponse(db, tap);
    expect(countGlasses(db, WED)).toBe(1);
  });

  it('is asked about once, with safe defaults', () => {
    const fresh = getReminderSettings(createTestDb());
    expect(fresh).toMatchObject({
      asked: false,
      medicines: false,
      medicineRing: 'alarm',
      dates: true,
      again: 15,
      showNames: false,
    });
  });
});

describe('writing down expenses', () => {
  const at = (now: number) =>
    planReminders(db, now).filter((r) => r.id.startsWith('expenses:'));
  const noon = timeOn(WED, 720);

  it('is every day at the chosen time, while there is a budget', () => {
    expect(at(noon)).toEqual([]);
    setBudget(db, monthOf(WED, 1), 1_000_000, false);
    expect(at(noon)).toHaveLength(30);
    expect(at(noon)[0]).toMatchObject({ id: `expenses:${WED}`, at: timeOn(WED, 1260) });
    changeMoneySettings(db, { remindAt: 1200 });
    expect(at(noon)[1].at).toBe(timeOn(THU, 1200));
    // Today's has passed.
    expect(at(timeOn(WED, 1201))[0].id).toBe(`expenses:${THU}`);
    changeMoneySettings(db, { remind: false });
    expect(at(noon)).toEqual([]);
  });

  it('stops with a budget for one month alone', () => {
    setBudget(db, monthOf(WED, 1), 1_000_000, true);
    expect(at(noon).map((r) => r.id)).toEqual([`expenses:${WED}`, `expenses:${THU}`]);
  });
});
