import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getHall } from '@/features/hall/today';
import { draftOf, readDraft, type StockDraft } from '@/features/health/stock-draft';
import {
  deleteMedicine,
  getDoses,
  getMedicines,
  markDose,
  saveMedicine,
  type MedicineInput,
} from '@/features/health/medicines';
import { doseLogs, medicines } from '@/features/health/schema';
import {
  describeForecast,
  describeLeft,
  getStocks,
  quietStocks,
  readDose,
  runsOut,
  saveWithStock,
  setCount,
  type StockInput,
} from '@/features/health/stock';
import { planReminders } from '@/features/reminders/plan';
import { changeReminderSettings } from '@/features/reminders/settings';
import { handleResponse } from '@/features/reminders/sync';
import { dayKey, timeOn } from '@/shared/lib/dates';

import { createTestDb } from './db';

vi.mock('@/shared/alarms/device', () => ({ isSupported: false }));
vi.mock('@/shared/notifications/device', () => ({
  setUpNotifications: async () => {},
  getStatus: async () => ({ allowed: false, canAsk: true, exact: true }),
  dismiss: async () => {},
}));

const SAT = '2027-01-02';
const SUN = '2027-01-03';
const thyroid = (o: Partial<MedicineInput> = {}): MedicineInput => ({
  name: 'Thyroid',
  dose: '1 tablet',
  issueId: null,
  food: 'before',
  startsOn: SUN,
  endsOn: null,
  daysMask: 127,
  remind: true,
  times: [390],
  ...o,
});
const pack = (o: object = {}): StockInput => ({
  amount: 120,
  guess: false,
  pack: 120,
  each: 1,
  daysBefore: 2,
  ...o,
});

let db: ReturnType<typeof createTestDb>;
const at = (day: string, minute: number) => vi.setSystemTime(timeOn(day, minute));
const only = (day: string) => getStocks(db, day)[0];
const save = (stock = pack(), o: Partial<MedicineInput> = {}, id?: number) =>
  saveWithStock(db, thyroid(o), stock, Date.now(), id);
const mark = (day: string, outcome: 'taken' | 'skipped', minute = 400) =>
  getDoses(db, day)
    .filter((d) => d.outcome === null)
    .forEach((d) => markDose(db, day, d, minute, outcome));
const plan = (prefix: string) =>
  planReminders(db, Date.now()).filter((r) => r.id.startsWith(prefix));

beforeEach(() => {
  vi.useFakeTimers();
  at(SAT, 600);
  db = createTestDb();
  changeReminderSettings(db, { asked: true, medicines: true, medicineRing: 'notify' });
});
/** As if it was added on Saturday at 10 in the morning. */
const added = (id: number) => {
  db.update(medicines)
    .set({ createdAt: timeOn(SAT, 600) / 1000 })
    .where(eq(medicines.id, id))
    .run();
  return id;
};

describe('a pack just bought', () => {
  it('says when it ends, and reminds two days before', () => {
    added(save());
    expect(only(SAT)).toMatchObject({
      left: 120,
      lastDay: '2027-05-02',
      buyOn: '2027-04-30',
      state: null,
    });
    expect(describeForecast(only(SAT), SAT)).toBe(
      'Enough until Sunday 2 May. I’ll remind you on Friday 30 April.',
    );
    expect(plan('refill').map((r) => dayKey(new Date(r.at)))[0]).toBe('2027-04-30');
  });
  it('counts doses nobody marked from the day after, but not skipped ones', () => {
    added(save());
    expect(only(SUN).left).toBe(120);
    expect(only('2027-01-04').left).toBe(119);
    mark(SUN, 'skipped');
    expect(only('2027-01-04').left).toBe(120);
    mark('2027-01-04', 'taken');
    expect(only('2027-01-04').left).toBe(119);
  });
  it('keeps to the days and times it is taken', () => {
    added(save(pack({ amount: 10 }), { times: [390, 1230], daysMask: 0b1 }));
    // Mondays only, two each.
    expect(only(SAT).lastDay).toBe('2027-02-01');
    added(save(pack({ amount: 5, each: 0.5 }), { name: 'Half', times: [390] }));
    expect(getStocks(db, SAT).find((s) => s.medicine.name === 'Half')?.lastDay).toBe('2027-01-12');
  });
  it('is left out for a short course, and forgotten when it becomes one', () => {
    const id = added(save());
    save(pack(), { endsOn: '2027-01-07' }, id);
    expect(getStocks(db, SAT)).toEqual([]);
    save('off', {}, id);
    expect(getStocks(db, SAT)).toEqual([]);
  });
  it('goes with the medicine when that is deleted', () => {
    const id = added(save());
    deleteMedicine(db, id);
    expect(getStocks(db, SAT)).toEqual([]);
  });
  it('keeps what was used when the times change', () => {
    const id = added(save());
    at('2027-01-13', 600);
    expect(only('2027-01-13').left).toBe(110);
    save({ keep: true, each: 1, daysBefore: 5 }, { times: [390, 1230] }, id);
    expect(only('2027-01-13')).toMatchObject({ left: 110, stock: { daysBefore: 5, pack: 120 } });
    // Yesterday's two, and today's first one that nobody marked.
    expect(only('2027-01-14').left).toBe(108);
  });
});

describe('a pack already open', () => {
  const half = pack({ amount: 60, guess: true });
  it('is counted once, when only a few should be left', () => {
    const id = added(save(half));
    expect(only(SAT)).toMatchObject({ askOn: '2027-02-12', state: null });
    expect(only('2027-02-12')).toMatchObject({ left: 20, state: 'count' });
    expect(describeLeft(only('2027-02-12'))).toBe('About 20 left');
    expect(plan('count')[0]).toMatchObject({ title: 'How many are left?', id: 'count:2027-02-12' });

    at('2027-02-12', 540);
    setCount(db, id, { amount: 14, guess: false }, Date.now());
    const now = only('2027-02-12');
    expect(now).toMatchObject({ left: 14, askOn: null, state: null, lastDay: '2027-02-25' });
    expect(now.buyOn).toBe('2027-02-23');
  });
  it('still reminds them to buy if they never count', () => {
    added(save(half));
    const { buyOn } = only(SAT);
    expect(only(buyOn).state).toBe('low');
  });
});

describe('running low', () => {
  const two = () => added(save(pack({ amount: 2 })));
  it('asks each morning until more is bought, and never names it unless told to', () => {
    const id = two();
    expect(only(SAT).state).toBe('low');
    const [first, second] = plan('refill');
    expect([first.id, second.id]).toEqual(['refill:2027-01-03', 'refill:2027-01-04']);
    expect(first.body).toBe('One of your medicines runs out tomorrow');
    expect(plan('refill').at(-1)?.body).toBe('One of your medicines has run out');
    changeReminderSettings(db, { showNames: true });
    expect(plan('refill')[0].body).toBe('Thyroid runs out tomorrow');

    setCount(db, id, { amount: 122, guess: false }, Date.now());
    expect(only(SAT)).toMatchObject({ left: 122, state: null });
  });
  it('is in the hall without its name', () => {
    two();
    const { soon } = getHall(db, Date.now());
    expect(soon).toMatchObject([{ title: 'Buy more medicine', days: 2 }]);
    expect(JSON.stringify(soon)).not.toContain('Thyroid');
  });
  it('is quiet for a day when they say so, however often the tap comes', async () => {
    two();
    at(SUN, 541);
    await handleResponse(db, { id: 'refill:2027-01-03', action: 'later' });
    await handleResponse(db, { id: 'refill:2027-01-03', action: 'later' });
    expect(only(SUN).state).toBeNull();
    expect(only('2027-01-04').state).toBe('low');
    expect(plan('refill')[0].id).toBe('refill:2027-01-04');
  });
  it('comes even when its doses have no reminder, but not when medicines are off', () => {
    added(save(pack({ amount: 2 }), { remind: false }));
    expect(plan('refill').length).toBeGreaterThan(0);
    changeReminderSettings(db, { medicines: false });
    expect(plan('refill')).toEqual([]);
  });
  it('leaves medicines without a number alone', () => {
    saveMedicine(db, thyroid());
    quietStocks(db, SAT);
    expect([getStocks(db, SAT), plan('refill'), getMedicines(db).length]).toEqual([[], [], 1]);
    expect(db.select().from(doseLogs).all()).toEqual([]);
  });
});

describe('what is typed', () => {
  it('takes the number from a dose, but never from a strength', () => {
    expect(
      ['1 tablet', '10 ml', '1/2 tablet', 'half a tablet', '500 mg', '25mcg', 'one', ''].map(
        readDose,
      ),
    ).toEqual(['1', '10', '0.5', '0.5', '', '', '', '']);
  });
  it('says what is missing', () => {
    const read = (o: Partial<StockDraft>, dose = '1 tablet') =>
      readDraft({ ...draftOf(), ...o }, dose);
    expect(read({}).stock).toBe('off');
    expect(read({ kind: 'new' }).missing).toBe('Type how many are in a full pack.');
    expect(read({ kind: 'new', pack: '120' }, '500 mg').missing).toBe(
      'Type how many you use each time.',
    );
    expect(read({ kind: 'open', pack: '120' }).missing).toBe('Choose about how much is left.');
    expect(read({ kind: 'open', pack: '120', share: 0.5 }).stock).toMatchObject({
      amount: 60,
      guess: true,
    });
    expect(read({ kind: 'open', pack: '43', share: 0 }).stock).toMatchObject({
      amount: 43,
      guess: false,
    });
  });
  it('is said in plain words', () => {
    expect(runsOut('2027-01-04', SAT)).toBe('runs out on Monday');
    expect(runsOut(SAT, SAT)).toBe('runs out today');
    expect(runsOut(null, SAT)).toBe('has run out');
  });
});
