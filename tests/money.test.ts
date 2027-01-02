import { beforeEach, describe, expect, it, vi } from 'vitest';

import { addEntry, saveThing } from '@/features/household/things';
import { guessKind } from '@/features/money/kinds';
import {
  getGrowth,
  getSetBudget,
  getSpent,
  getSummary,
  saveExpense,
  setBudget, getClosing } from '@/features/money/money';
import { answerLeftover, changeMoneySettings, getMoneySettings, monthAfter, monthBefore, monthOf } from '@/features/money/months';
import {
  couldChangePast,
  daysOf,
  describeRegular,
  getRegular,
  resumeRegular,
  saveRegular,
  setAmount,
  setDayAmount,
  skipAway,
  skipDay,
  stopRegular,
  type RegularInput,
} from '@/features/money/regulars';
import {
  asksForPlan,
  closeEnvelope,
  getEnvelopes,
  getUnpaid,
  moveEnvelope,
} from '@/features/money/envelopes';
import { getPlan, savePlan } from '@/features/money/plan';
import { saveOccasion } from '@/features/devotion/occasions';
import { planReminders } from '@/features/reminders/plan';
import { timeOn } from '@/shared/lib/dates';
import { formatShort, parseRupees, toRupeeText } from '@/shared/lib/money';

import { setValue } from '@/shared/db/values';

import { createTestDb } from './db';

vi.mock('@/shared/alarms/device', () => ({ isSupported: true }));

const TODAY = '2027-01-12';
const JAN = { start: '2027-01-01', end: '2027-01-31' };
const regular = (o: Partial<RegularInput> = {}): RegularInput => ({
  name: 'Milk',
  kind: 'groceries',
  startsOn: '2027-01-01',
  unit: 'day',
  every: 1,
  daysMask: 127,
  fixed: true,
  amount: 6000,
  ...o,
});
const spend = (amount: number, day: string, kind: 'eating' | 'travel' = 'eating') =>
  saveExpense(db, { kind, name: '', amount, day }, null);

let db: ReturnType<typeof createTestDb>;
beforeEach(() => {
  db = createTestDb();
});

describe('a money month', () => {
  it('starts on any day up to the 28th', () => {
    expect(monthOf(TODAY, 1)).toEqual(JAN);
    expect(monthOf('2027-01-24', 25)).toEqual({
      start: '2026-12-25',
      end: '2027-01-24',
    });
    expect(monthOf('2027-01-25', 25)).toEqual({
      start: '2027-01-25',
      end: '2027-02-24',
    });
    expect(monthOf('2027-03-01', 28)).toEqual({
      start: '2027-02-28',
      end: '2027-03-27',
    });
    expect(monthBefore(JAN, 1).start).toBe('2026-12-01');
    expect(monthAfter(JAN, 1)).toEqual({
      start: '2027-02-01',
      end: '2027-02-28',
    });
  });
});

describe('the budget', () => {
  it('goes down with expenses, and keeps regulars aside from the start', () => {
    setBudget(db, JAN, 2_500_000, false);
    saveRegular(db, regular(), TODAY);
    saveRegular(
      db,
      regular({
        name: 'Wifi',
        kind: 'bills',
        unit: 'month',
        startsOn: '2027-01-15',
        amount: 99_900,
      }),
      TODAY,
    );
    spend(85_000, '2027-01-11');
    const s = getSummary(db, TODAY);
    // 12 days of milk so far, 19 more to come.
    expect(s.spent).toBe(12 * 6000 + 85_000);
    expect(s.kept).toBe(19 * 6000 + 99_900);
    expect(s.left).toBe(2_500_000 - s.spent - s.kept);
    expect(s.daysLeft).toBe(20);
    expect(s.kinds).toEqual([
      { kind: 'eating', amount: 85_000 },
      { kind: 'groceries', amount: 72_000 },
    ]);
    expect(s.coming.slice(0, 1).map((d) => [d.regular.name, d.day])).toEqual([
      ['Milk', '2027-01-13'],
    ]);
  });

  it('is the same at the end of the day as at the start when only regulars come', () => {
    setBudget(db, JAN, 2_500_000, false);
    saveRegular(db, regular(), TODAY);
    expect(getSummary(db, '2027-01-02').left).toBe(getSummary(db, '2027-01-30').left);
  });

  it('carries on until it is changed, or changes for one month alone', () => {
    const feb = monthAfter(JAN, 1);
    setBudget(db, JAN, 100, false);
    setBudget(db, JAN, 150, true);
    expect([
      getSetBudget(db, monthBefore(JAN, 1)),
      getSetBudget(db, JAN),
      getSetBudget(db, feb),
    ]).toEqual([null, 150, 100]);
    setBudget(db, JAN, 200, false);
    expect([getSetBudget(db, JAN), getSetBudget(db, feb)]).toEqual([200, 200]);
  });

  it('adds what was left over only when asked, and never a debt', () => {
    const dec = monthBefore(JAN, 1);
    setBudget(db, monthBefore(dec, 1), 1000, false);
    spend(300, '2026-11-20');
    spend(1500, '2026-12-05');
    expect(getSummary(db, TODAY).carried).toBe(0);
    changeMoneySettings(db, { leftover: 'carry' });
    // November leaves 700, so December has 1700 and leaves 200.
    expect(getSummary(db, TODAY)).toMatchObject({ carried: 200, left: 1200 });
    spend(9000, '2026-12-06');
    expect(getSummary(db, TODAY).carried).toBe(0);
  });

  it('asks about what last month left, and takes the answer', () => {
    const dec = monthBefore(JAN, 1);
    setBudget(db, dec, 1000, false);
    spend(300, '2026-12-05');
    const closing = () => getClosing(db, TODAY);
    expect(closing()).toEqual({ month: dec, left: 700, choice: 'ask', unknown: [], recorded: true });
    // Until then the month starts fresh.
    expect(getSummary(db, TODAY)).toMatchObject({ carried: 0, left: 1000 });
    answerLeftover(db, dec, 'carry');
    expect(closing()?.choice).toBe('carry');
    expect(getSummary(db, TODAY)).toMatchObject({ carried: 700, left: 1700 });
    // One found later still counts.
    spend(200, '2026-12-30');
    expect(getSummary(db, TODAY).carried).toBe(500);
    answerLeftover(db, dec, 'fresh');
    expect(getSummary(db, TODAY).carried).toBe(0);
    // It is only for that month.
    expect(getClosing(db, '2027-02-03')).toMatchObject({ month: JAN, left: 1000, choice: 'ask' });
    spend(5000, '2026-12-31');
    expect(closing()).toBeNull();
  });

  it('says when what was left can’t be trusted', () => {
    setBudget(db, monthBefore(JAN, 1), 100_000, false);
    saveRegular(
      db,
      regular({ name: 'Electricity', unit: 'month', startsOn: '2026-12-10', fixed: false }),
      '2026-12-01',
    );
    expect(getClosing(db, TODAY)).toMatchObject({ unknown: ['Electricity'], recorded: false });
  });

  it('has nothing to ask in the first month, or without a budget', () => {
    expect(getClosing(db, TODAY)).toBeNull();
    setBudget(db, JAN, 1000, false);
    expect(getClosing(db, TODAY)).toBeNull();
  });

  it('keeps adding on for someone who chose that before it could ask', () => {
    setValue(db, 'money', { startDay: 1, carry: true });
    expect(getMoneySettings(db).leftover).toBe('carry');
    setValue(db, 'money', { startDay: 1, carry: false });
    expect(getMoneySettings(db)).toMatchObject({ leftover: 'ask', remind: true, remindAt: 1260 });
  });

  it('has nothing to say without one', () => {
    spend(100, TODAY);
    expect(getSummary(db, TODAY)).toMatchObject({ budget: null, spent: 100 });
  });
});

describe('everyday money', () => {
  const plan = () => {
    setBudget(db, JAN, 6_000_000, false);
    const monthly = (name: string, startsOn: string, amount: number) =>
      saveRegular(db, regular({ name, kind: 'bills', unit: 'month', startsOn, amount }), TODAY);
    monthly('Rent', '2027-01-01', 2_500_000);
    monthly('Wifi', '2027-01-15', 100_000);
    saveRegular(db, regular(), TODAY);
  };
  const of = (day = TODAY) => getSummary(db, day);

  it('is the budget without everything that repeats', () => {
    plan();
    spend(500_000, '2027-01-03');
    const { fixed, everyday, left } = of();
    expect(fixed).toEqual({
      total: 2_600_000 + 31 * 6000,
      paid: 2_500_000 + 12 * 6000,
      coming: 100_000 + 19 * 6000,
      days: ['2027-01-01', '2027-01-15'],
    });
    expect(everyday.budget).toBe(6_000_000 - fixed.total);
    expect(everyday.budget - everyday.spent).toBe(left);
    expect(everyday.kinds).toEqual([{ kind: 'eating', amount: 500_000 }]);
    // Each day has everything, with the rent and the milk.
    const { days, spent } = of();
    expect(days).toHaveLength(31);
    expect(days[0]).toMatchObject({ day: '2027-01-01', amount: 2_506_000 });
    expect(days[2]).toMatchObject({ day: '2027-01-03', amount: 506_000 });
    expect(days.reduce((sum, d) => sum + d.amount, 0)).toBe(spent);
  });

  it('says how long it lasts, once there is enough to go by', () => {
    setBudget(db, JAN, 2_000_000, false);
    // Nothing written down says nothing.
    expect(of().everyday.lastsUntil).toBeNull();
    spend(400_000, '2027-01-02');
    expect(of('2027-01-04').everyday.lastsUntil).toBeNull();
    expect(of().everyday.lastsUntil).toBe(JAN.end);
    spend(800_000, '2027-01-12');
    // 1000 a day, with 8000 left.
    expect(of().everyday.lastsUntil).toBe('2027-01-20');
    // All of it, and no more.
    spend(800_000, '2027-01-12');
    expect(of()).toMatchObject({ left: 0, everyday: { lastsUntil: null, ranOut: null } });
  });

  it('knows the day it ran out', () => {
    setBudget(db, JAN, 100_000, false);
    spend(100_000, '2027-01-03');
    expect(of().everyday.ranOut).toBeNull();
    spend(100, '2027-01-07');
    expect(of().everyday).toMatchObject({ ranOut: '2027-01-07', lastsUntil: null });
  });

  it('is below nothing when regulars alone are more', () => {
    plan();
    setBudget(db, JAN, 1_000_000, false);
    expect(of().everyday.budget).toBeLessThan(0);
  });

  it('remembers how it was shown', () => {
    expect(getMoneySettings(db).view).toBe('jar');
    changeMoneySettings(db, { leftover: 'carry' });
    changeMoneySettings(db, { view: 'days' });
    expect(getMoneySettings(db)).toMatchObject({ startDay: 1, leftover: 'carry', view: 'days' });
  });
});

describe('regulars', () => {
  const days = (id: number) => daysOf(getRegular(db, id)!, JAN.start, JAN.end);

  it('cost nothing on a day that was skipped', () => {
    const id = saveRegular(db, regular(), TODAY);
    skipDay(db, id, '2027-01-16', true);
    skipDay(db, id, '2027-01-17', true);
    skipDay(db, id, '2027-01-17', false);
    expect(
      days(id)
        .filter((d) => d.skipped)
        .map((d) => d.day),
    ).toEqual(['2027-01-16']);
    expect(getSpent(db, JAN.start, JAN.end)).toHaveLength(30);
  });

  it('keep old prices for old days', () => {
    const id = saveRegular(db, regular(), TODAY);
    saveRegular(db, regular({ amount: 6400 }), TODAY, id);
    saveRegular(db, regular({ amount: 6600 }), TODAY, id);
    const cost = (day: string) => days(id).find((d) => d.day === day)?.amount;
    expect([cost('2027-01-11'), cost(TODAY), cost('2027-01-31')]).toEqual([6000, 6600, 6600]);
  });

  it('come only on their weekdays, and stop without losing the past', () => {
    const id = saveRegular(db, regular({ daysMask: 31 }), TODAY);
    expect(days(id)).toHaveLength(21);
    stopRegular(db, id, TODAY);
    expect(days(id).at(-1)?.day).toBe('2027-01-11');
    expect(describeRegular(regular({ daysMask: 31 }))).toBe('Monday to Friday');
    expect(describeRegular(regular({ unit: 'month' }))).toBe('Every month');
  });

  const dates = (id: number) => days(id).map((d) => Number(d.day.slice(-2)));
  const costs = (id: number) => days(id).map((d) => d.amount);
  const rent = (o: Partial<RegularInput> = {}) =>
    regular({ name: 'Rent', kind: 'bills', unit: 'month', amount: 250_000, ...o });

  it('can have a wrong amount put right in the past too', () => {
    const id = saveRegular(db, rent(), TODAY);
    saveRegular(db, rent({ amount: 2_500_000 }), TODAY, id);
    expect(costs(id)).toEqual([250_000]);
    saveRegular(db, rent({ amount: 2_600_000 }), TODAY, id, true);
    expect(costs(id)).toEqual([2_600_000]);
  });

  it('can cost something else on one day', () => {
    const id = saveRegular(db, regular({ unit: 'week' }), TODAY);
    setDayAmount(db, days(id)[0], 9000);
    setDayAmount(db, days(id)[1], 6000);
    saveRegular(db, regular({ unit: 'week', amount: 7000 }), TODAY, id, true);
    expect(costs(id)).toEqual([9000, 7000, 7000, 7000, 7000]);
    setDayAmount(db, days(id)[0], 7000);
    expect(getRegular(db, id)!.different).toEqual([]);
  });

  it('keep their old days when they come at other times', () => {
    const id = saveRegular(db, regular(), TODAY);
    saveRegular(db, regular({ daysMask: 31 }), TODAY, id);
    // The 9th and 10th were a weekend, and so are the 16th and 17th.
    expect(dates(id).slice(7, 16)).toEqual([8, 9, 10, 11, 12, 13, 14, 15, 18]);
    saveRegular(db, regular({ daysMask: 127 }), TODAY, id);
    expect(days(id)).toHaveLength(31);
    saveRegular(db, regular({ daysMask: 31 }), TODAY, id, true);
    expect(days(id)).toHaveLength(21);
  });

  it('keep the day they are due, and can move it without losing what was paid', () => {
    const id = saveRegular(db, rent(), TODAY);
    saveRegular(db, rent({ every: 2 }), TODAY, id);
    const until = (to: string) => daysOf(getRegular(db, id)!, JAN.start, to).map((d) => d.day);
    expect(until('2027-03-31')).toEqual(['2027-01-01', '2027-03-01']);
    saveRegular(db, rent({ startsOn: '2027-02-05' }), TODAY, id);
    expect(until('2027-03-31')).toEqual(['2027-01-01', '2027-02-05', '2027-03-05']);
    // Set to an earlier day, it still adds nothing to the past.
    saveRegular(db, rent({ startsOn: '2027-01-05' }), '2027-01-14', id);
    expect(until('2027-02-28')).toEqual(['2027-01-01', '2027-02-05']);
    saveRegular(db, rent({ startsOn: '2027-01-05' }), '2027-01-14', id, true);
    expect(until('2027-02-28')).toEqual(['2027-01-01', '2027-02-05']);
  });

  it('leave the days they were stopped empty, even when the past is put right', () => {
    const id = saveRegular(db, regular(), TODAY);
    stopRegular(db, id, '2027-01-05');
    resumeRegular(db, id, TODAY);
    const gone = [5, 6, 7, 8, 9, 10, 11];
    expect(days(id)).toHaveLength(31 - gone.length);
    expect(dates(id).filter((d) => gone.includes(d))).toEqual([]);
    saveRegular(db, regular({ every: 2, amount: 7000 }), TODAY, id, true);
    expect(dates(id)).toEqual([1, 3, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31]);
    expect(new Set(costs(id))).toEqual(new Set([7000]));
    stopRegular(db, id, TODAY);
    resumeRegular(db, id, TODAY);
    expect(dates(id)).toHaveLength(12);
  });

  it('start to ask from today, without asking about the past', () => {
    const id = saveRegular(db, regular(), TODAY);
    saveRegular(db, regular({ fixed: false }), TODAY, id);
    const unknown = days(id).filter((d) => d.unknown);
    expect(unknown).toHaveLength(20);
    expect(unknown[0].day).toBe(TODAY);
  });

  it('only ask about the past when there is one and it could change', () => {
    const could = (id: number, o: Partial<RegularInput>) =>
      couldChangePast(getRegular(db, id)!, regular(o), TODAY);
    const id = saveRegular(db, regular(), TODAY);
    expect([could(id, {}), could(id, { name: 'Curd', fixed: false })]).toEqual([false, false]);
    expect([could(id, { amount: 1 }), could(id, { daysMask: 31 })]).toEqual([true, true]);
    const later = saveRegular(db, regular({ startsOn: '2027-02-01' }), TODAY);
    expect(could(later, { amount: 1 })).toBe(false);
    // Nothing has been paid yet, so moving its start back fills in the days.
    saveRegular(db, regular({ amount: 7000 }), TODAY, later);
    expect([...new Set(costs(later))]).toEqual([7000]);
    expect(days(later)).toHaveLength(31);
  });

  it('ask how much a changing bill was, then guess with that', () => {
    const id = saveRegular(
      db,
      regular({
        name: 'Electricity',
        unit: 'month',
        fixed: false,
        startsOn: '2027-01-10',
        amount: 150_000,
      }),
      TODAY,
    );
    expect(getSummary(db, TODAY)).toMatchObject({ spent: 0, kept: 150_000 });
    expect(getSummary(db, TODAY).unknown).toHaveLength(1);
    setAmount(db, id, '2027-01-10', 172_300);
    expect(getSummary(db, TODAY)).toMatchObject({
      spent: 172_300,
      kept: 0,
      unknown: [],
    });
    expect(daysOf(getRegular(db, id)!, '2027-02-01', '2027-02-28')[0]).toMatchObject({
      amount: 172_300,
      unknown: true,
    });
    const titles = planReminders(db, timeOn(TODAY, 600)).filter((r) => r.id.startsWith('bill:'));
    expect(titles[0]).toMatchObject({
      title: 'How much was Electricity?',
      at: timeOn('2027-02-10', 540),
    });
  });

  it('are skipped together for a trip, but not the monthly ones', () => {
    const milk = saveRegular(db, regular(), TODAY);
    saveRegular(db, regular({ name: 'Wifi', unit: 'month', startsOn: '2027-01-17' }), TODAY);
    expect(skipAway(db, '2027-01-16', '2027-01-18')).toBe(3);
    expect(skipAway(db, '2027-01-16', '2027-01-18')).toBe(0);
    expect(days(milk).filter((d) => d.skipped)).toHaveLength(3);
  });
});

describe('spending on things', () => {
  it('is counted once, from the history of the thing', () => {
    const id = saveThing(
      db,
      { kind: 'vehicle', picture: 'scooter', name: 'Scooter', insideId: null },
      [],
      [],
    );
    addEntry(db, id, {
      name: 'Service',
      day: TODAY,
      cost: 90_000,
      note: '',
      kind: null,
    });
    addEntry(db, id, {
      name: 'Washed',
      day: TODAY,
      cost: null,
      note: '',
      kind: null,
    });
    saveExpense(db, { kind: 'bills', name: '', amount: 5000, day: TODAY }, id);
    expect(getSpent(db, TODAY, TODAY).map((s) => [s.name, s.kind, s.from])).toEqual([
      ['Bills', 'bills', 'thing'],
      ['Service', 'travel', 'thing'],
    ]);
  });
});

describe('what grew', () => {
  it('compares with the same day last month', () => {
    expect(getGrowth(db, TODAY)).toBeNull();
    spend(1000, '2026-12-10');
    spend(9000, '2026-12-20');
    spend(3500, '2027-01-10');
    spend(200, '2027-01-10', 'travel');
    expect(getGrowth(db, TODAY)).toEqual({ kind: 'eating', more: 2500 });
  });
});

describe('amounts', () => {
  it('are read as people type them', () => {
    expect(
      ['240', '1,24,500', '₹ 45.5', '45.50', '0', '', 'abc', '1.234', '-5'].map(parseRupees),
    ).toEqual([24_000, 12_450_000, 4550, 4550, null, null, null, null, null]);
    expect([24_000, 4550].map(toRupeeText)).toEqual(['240', '45.50']);
  });
  it('are short where there is little room', () => {
    expect([0, 42_000, 165_000, 999_900, 1_250_000, 12_450_000].map(formatShort)).toEqual([
      '₹0',
      '₹420',
      '₹1,650',
      '₹9,999',
      '₹12.5k',
      '₹1.2L',
    ]);
  });
  it('know what milk and wifi are for', () => {
    expect(['Milk', 'Airtel wifi', 'Rent'].map(guessKind)).toEqual(['groceries', 'bills', null]);
  });
});

describe('planning a month', () => {
  const item = (name: string, amount: number, o = {}) => ({
    name,
    amount,
    many: false,
    occasionId: null,
    ...o,
  });
  const named = (name: string) =>
    getEnvelopes(db, JAN).find((e) => e.name === name) ?? expect.fail(name);
  const pay = (amount: number, envelopeId: number | null, day = TODAY) =>
    saveExpense(db, { kind: 'shopping', name: '', amount, day, envelopeId }, null);
  const plan = () =>
    savePlan(
      db,
      JAN,
      [item('Sankranti', 600_000, { many: true }), item('Bike insurance', 180_000)],
      2_200_000,
    );

  it('keeps envelopes aside, and the next month goes on without them', () => {
    plan();
    const { left, aside, everyday } = getSummary(db, TODAY);
    expect({ left, aside, everyday: everyday.budget }).toEqual({
      left: 1_420_000,
      aside: 780_000,
      everyday: 1_420_000,
    });
    expect(getSetBudget(db, { start: '2027-02-01', end: '2027-02-28' })).toBe(1_420_000);
    expect(getSummary(db, '2027-02-03').aside).toBe(0);
  });

  it('pays from an envelope first, and only the rest from everyday', () => {
    plan();
    pay(240_000, named('Sankranti').id);
    expect(getSummary(db, TODAY)).toMatchObject({ left: 1_420_000, aside: 540_000 });
    pay(460_000, named('Sankranti').id);
    const { left, everyday, spent } = getSummary(db, TODAY);
    expect({ left, spent }).toEqual({ left: 1_320_000, spent: 700_000 });
    expect(everyday.budget - everyday.spent).toBe(left);
    expect(everyday.kinds).toEqual([{ kind: 'shopping', amount: 100_000 }]);
  });

  it('gives back what was not used once it is over, and takes it again', () => {
    plan();
    const { id } = named('Sankranti');
    pay(240_000, id);
    closeEnvelope(db, id, true);
    const { left, everyday } = getSummary(db, TODAY);
    expect(left).toBe(1_780_000);
    expect(everyday.budget - everyday.spent).toBe(left);
    closeEnvelope(db, id, false);
    expect(getSummary(db, TODAY).left).toBe(1_420_000);
  });

  it('counts what was spent on a thing too', () => {
    plan();
    const bike = saveThing(
      db,
      { kind: 'vehicle', picture: 'scooter', name: 'Bike', insideId: null },
      [],
      [],
    );
    saveExpense(
      db,
      { kind: 'travel', name: 'Insurance', amount: 180_000, day: TODAY, envelopeId: named('Bike insurance').id },
      bike,
    );
    expect(named('Bike insurance')).toMatchObject({ used: 180_000, left: 0 });
    expect(getSummary(db, TODAY).left).toBe(1_420_000);
  });

  it('can be changed, and what was paid from one taken off is everyday spending', () => {
    plan();
    pay(240_000, named('Sankranti').id);
    const bike = named('Bike insurance');
    savePlan(db, JAN, [{ ...item('Bike insurance', 200_000), id: bike.id }], 1_620_000);
    expect(getEnvelopes(db, JAN)).toHaveLength(1);
    const { left, everyday } = getSummary(db, TODAY);
    expect({ left, spent: everyday.spent }).toEqual({ left: 1_180_000, spent: 240_000 });
  });

  it('starts from regulars, festivals and last month', () => {
    saveRegular(db, regular(), TODAY);
    saveOccasion(db, { name: 'Sankranti', day: '2027-01-15', minuteOfDay: null, notices: 0, note: '' });
    saveOccasion(db, { name: 'Ugadi', day: '2027-04-07', minuteOfDay: null, notices: 0, note: '' });
    for (let d = 10; d < 22; d++) spend(10_000, `2026-12-${d}`);
    const first = getPlan(db, TODAY);
    expect(first.fixed).toMatchObject([{ name: 'Milk', amount: 31 * 6000 }]);
    expect(first.festivals.map((o) => o.name)).toEqual(['Sankranti']);
    expect(first).toMatchObject({ everyday: 120_000, spentBefore: 120_000 });
    const [sankranti] = first.festivals;
    savePlan(db, JAN, [item('Sankranti', 50_000, { occasionId: sankranti.id })], 31 * 6000 + 200_000);
    expect(getPlan(db, TODAY)).toMatchObject({ everyday: 150_000, festivals: [] });
  });

  it('asks for a plan only at the start, and once about a bill put off', () => {
    setBudget(db, JAN, 1_000_000, false);
    expect(asksForPlan(db, JAN, '2027-01-07')).toBe(true);
    expect(asksForPlan(db, JAN, '2027-01-08')).toBe(false);
    plan();
    expect(asksForPlan(db, JAN, '2027-01-02')).toBe(false);
    pay(1000, named('Sankranti').id);
    const [bill, ...none] = getUnpaid(db, JAN);
    expect([bill.name, none.length]).toEqual(['Bike insurance', 0]);
    moveEnvelope(db, bill.id, { start: '2027-02-01', end: '2027-02-28' });
    expect(getUnpaid(db, JAN)).toEqual([]);
    expect(getSummary(db, '2027-02-03').aside).toBe(180_000);
  });
});
