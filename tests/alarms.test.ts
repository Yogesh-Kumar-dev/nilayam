import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getDoses, saveMedicine } from '@/features/health/medicines';
import {
  deleteChore,
  describeRepeat,
  finishChore,
  getChores,
  latestOn,
  nextAfter,
  saveChore,
  startChore,
  type ChoreInput,
} from '@/features/household/chores';
import { planReminders, waitingAlarms } from '@/features/reminders/plan';
import { changeReminderSettings, changeWaterSettings } from '@/features/reminders/settings';
import { syncReminders } from '@/features/reminders/sync';
import { countGlasses } from '@/features/health/water';
import type { Alarm, AlarmAction, Answer } from '@/shared/alarms/types';
import { timeOn } from '@/shared/lib/dates';

import { createTestDb } from './db';

const phone = vi.hoisted(() => ({
  alarms: [] as Alarm[],
  waiting: [] as string[],
  answers: [] as Answer[],
  count: 0,
  allowed: true,
  duringSet: null as null | (() => void),
}));
vi.mock('@/shared/alarms/device', () => ({
  isSupported: true,
  getAnswers: async () => ({ seen: phone.count, answers: [...phone.answers] }),
  clearAnswers: async (upTo: number) => {
    phone.answers = phone.answers.filter((a) => a.n > upTo);
  },
  setAlarms: async (alarms: Alarm[], waiting: string[], seen: number) => {
    phone.duringSet?.();
    phone.duringSet = null;
    if (seen !== phone.count) return false;
    phone.alarms = alarms;
    phone.waiting = waiting;
    return true;
  },
}));
vi.mock('@/shared/notifications/device', () => ({
  setUpNotifications: async () => {},
  getStatus: async () => ({ allowed: phone.allowed, canAsk: true, exact: true }),
  getScheduled: async () => [],
  schedule: async () => {},
  cancel: async () => {},
  dismiss: async () => {},
}));

const WED = '2026-12-30';
const THU = '2026-12-31';
const chore = (o: Partial<ChoreInput> = {}): ChoreInput => ({
  name: 'Clean the water filter',
  startsOn: WED,
  minuteOfDay: 600,
  unit: 'month',
  every: 1,
  minutes: 20,
  ring: 'alarm',
  thingId: null,
  ...o,
});

let db: ReturnType<typeof createTestDb>;
const at = (day: string, minute: number) => {
  vi.setSystemTime(timeOn(day, minute));
};
const answer = (id: string, action: AlarmAction) => {
  phone.answers.push({ n: ++phone.count, id, action, at: Date.now() });
};
const now = () => getChores(db, Date.now())[0];
const plan = (prefix: string) =>
  planReminders(db, Date.now()).filter((r) => r.id.startsWith(prefix));

beforeEach(() => {
  vi.useFakeTimers();
  at(WED, 480);
  Object.assign(phone, { alarms: [], waiting: [], answers: [], count: 0, allowed: true, duringSet: null });
  db = createTestDb();
});

describe('how often a chore comes round', () => {
  it('counts from its first day', () => {
    const every3 = chore({ unit: 'day', every: 3 });
    expect(latestOn(every3, '2026-12-29')).toBeNull();
    expect(latestOn(every3, '2027-01-04')).toBe('2027-01-02');
    expect(nextAfter(every3, '2027-01-02')).toBe('2027-01-05');
    expect(nextAfter(chore({ unit: 'week', every: 2 }), WED)).toBe('2027-01-13');
    expect(nextAfter(chore({ unit: 'once' }), WED)).toBeNull();
  });

  it('keeps the 31st, using the last day of shorter months', () => {
    const monthly = chore({ startsOn: '2027-01-31' });
    expect(nextAfter(monthly, '2027-01-31')).toBe('2027-02-28');
    expect(nextAfter(monthly, '2027-02-28')).toBe('2027-03-31');
    expect(latestOn(monthly, '2028-02-29')).toBe('2028-02-29');
  });

  it('says so in words', () => {
    expect(describeRepeat({ unit: 'week', every: 2 })).toBe('every 2 weeks');
    expect(describeRepeat({ unit: 'day', every: 1 })).toBe('every day');
  });
});

describe('a chore', () => {
  it('goes from due to doing to done, then waits for next month', () => {
    saveChore(db, chore());
    expect(now()).toMatchObject({ state: 'due', day: WED });
    at(WED, 620);
    expect(now().state).toBe('late');
    startChore(db, 1, WED, Date.now());
    startChore(db, 1, WED, Date.now() + 60_000);
    expect(now()).toMatchObject({ state: 'doing', log: { startedAt: timeOn(WED, 620), checkAt: timeOn(WED, 640) } });
    finishChore(db, 1, WED, 'done', Date.now());
    finishChore(db, 1, WED, 'skipped', Date.now());
    expect(now()).toMatchObject({ state: 'later', day: '2027-01-30' });
  });

  it('never piles up missed days', () => {
    saveChore(db, chore({ unit: 'day' }));
    at('2027-01-05', 480);
    expect(getChores(db, Date.now())).toHaveLength(1);
    expect(now()).toMatchObject({ state: 'due', day: '2027-01-05' });
  });

  it('comes back the next days until it is done', () => {
    saveChore(db, chore());
    expect(plan('chore').slice(0, 5).map((r) => r.id)).toEqual([
      'chore:1:2026-12-30',
      'chore:1:2026-12-30@2026-12-31',
      'chore:1:2026-12-30@2027-01-01',
      'chore:1:2026-12-30@2027-01-02',
      'chore:1:2027-01-30',
    ]);
    finishChore(db, 1, WED, 'done', Date.now());
    expect(plan('chore')[0].id).toBe('chore:1:2027-01-30');
    deleteChore(db, 1);
    expect(plan('chore')).toEqual([]);
  });

  it('checks back after the time it takes', () => {
    saveChore(db, chore());
    at(WED, 603);
    startChore(db, 1, WED, Date.now());
    expect(plan('chore:1:2026-12-30')).toEqual([]);
    expect(plan('check')[0]).toMatchObject({
      id: 'check:1:2026-12-30',
      at: timeOn(WED, 623),
      title: 'Is it done?',
      body: 'Clean the water filter, started at 10:03',
    });
  });
});

describe('quiet hours', () => {
  it('silence chores and water, never medicines', () => {
    saveChore(db, chore({ minuteOfDay: 23 * 60 }));
    changeWaterSettings(db, { remind: true, from: 360, to: 480 });
    changeReminderSettings(db, { medicines: true });
    saveMedicine(db, { name: 'A', dose: '1', issueId: null, food: 'any', startsOn: WED, endsOn: WED, daysMask: 127, remind: true, times: [1380] });
    const ring = (prefix: string) => plan(prefix)[0].alarm?.ring;
    expect([ring('chore'), ring('water:2026-12-31:360'), ring('water:2026-12-31:480'), ring('dose')]).toEqual(['quiet', 'quiet', 'once', 'alarm']);
    changeReminderSettings(db, { quiet: false });
    expect(ring('chore')).toBe('alarm');
  });
});

describe('answers from an alarm', () => {
  it('start a chore, give it more time and finish it, at the time they were given', async () => {
    saveChore(db, chore());
    at(WED, 601);
    answer('chore:1:2026-12-30', 'start');
    at(WED, 700);
    await syncReminders(db);
    expect(now().log).toMatchObject({ startedAt: timeOn(WED, 601), checkAt: timeOn(WED, 621) });
    at(WED, 702);
    answer('check:1:2026-12-30', 'more10');
    await syncReminders(db);
    expect(phone.alarms.find((a) => a.id === 'check:1:2026-12-30')?.at).toBe(timeOn(WED, 712));
    answer('check:1:2026-12-30', 'done');
    await syncReminders(db);
    expect(now().state).toBe('later');
    expect(phone.answers).toEqual([]);
  });

  it('snooze and skip', async () => {
    saveChore(db, chore());
    at(WED, 600);
    answer('chore:1:2026-12-30', 'snooze');
    await syncReminders(db);
    expect(phone.alarms[0]).toMatchObject({ id: 'chore:1:2026-12-30', at: timeOn(WED, 610) });
    answer('chore:1:2026-12-30@2026-12-31', 'skip');
    await syncReminders(db);
    expect(now()).toMatchObject({ state: 'later', day: '2027-01-30' });
  });

  it('mark medicines as taken and count a glass once', async () => {
    changeReminderSettings(db, { medicines: true });
    changeWaterSettings(db, { remind: true });
    saveMedicine(db, { name: 'A', dose: '1', issueId: null, food: 'any', startsOn: WED, endsOn: THU, daysMask: 127, remind: true, times: [510] });
    expect(plan('late')).toEqual([]);
    at(WED, 545);
    answer('dose:2026-12-30:510', 'taken');
    answer('water:2026-12-30:540', 'drank');
    answer('water:2026-12-30:540', 'drank');
    await syncReminders(db);
    expect(getDoses(db, WED)[0]).toMatchObject({ outcome: 'taken', takenAt: 545 });
    expect(countGlasses(db, WED)).toBe(1);
  });

  it('are never lost when one arrives while planning', async () => {
    saveChore(db, chore());
    at(WED, 600);
    phone.duringSet = () => answer('chore:1:2026-12-30', 'start');
    await syncReminders(db);
    expect(now().state).toBe('doing');
    expect(phone.alarms[0].id).toBe('check:1:2026-12-30');
  });

  it('keep an alarm coming back only while nobody has answered', async () => {
    saveChore(db, chore());
    at(WED, 603);
    await syncReminders(db);
    expect(phone.waiting).toEqual(['chore:1:2026-12-30']);
    finishChore(db, 1, WED, 'done', Date.now());
    expect(waitingAlarms(db, Date.now())).toEqual([]);
  });

  it('ring nothing without permission', async () => {
    saveChore(db, chore());
    phone.allowed = false;
    await syncReminders(db);
    expect(phone.alarms).toEqual([]);
  });
});
