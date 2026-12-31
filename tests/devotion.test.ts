import { beforeEach, describe, expect, it, vi } from 'vitest';

import { saveOccasion } from '@/features/devotion/occasions';
import {
  deleteReading,
  describeReading,
  getReading,
  getReadingPage,
  getReadingPages,
  getReadings,
  isCounted,
  isForToday,
  lightLamp,
  nextUp,
  putOut,
  saveReading,
  setCount,
  setPage,
  type ReadingInput,
} from '@/features/devotion/readings';
import { readingLogs } from '@/features/devotion/schema';
import { changeDevotionSettings } from '@/features/devotion/settings';
import { planReminders } from '@/features/reminders/plan';
import { applyAnswer } from '@/features/reminders/sync';
import { timeOn } from '@/shared/lib/dates';

import { createTestDb } from './db';

vi.mock('@/shared/alarms/device', () => ({ isSupported: true }));
vi.mock('@/shared/notifications/device', () => ({}));

/** A Thursday. */
const TODAY = '2027-01-14';
const page = (n: number) => ({ data: `big${n}`, thumb: `small${n}` });
const input = (o: Partial<ReadingInput> = {}): ReadingInput => ({
  name: 'Morning verse',
  way: 'words',
  words: 'one\ntwo',
  otherWords: '',
  times: 1,
  part: 'morning',
  daysMask: 127,
  remind: 'no',
  minuteOfDay: 390,
  ...o,
});
let db: ReturnType<typeof createTestDb>;
const at = (id: number) => getReading(db, id, TODAY)!;
beforeEach(() => {
  db = createTestDb();
});

describe('lamps', () => {
  it('are lit for a day, and are out again the next', () => {
    const id = saveReading(db, input(), []);
    lightLamp(db, id, TODAY, 5);
    expect(at(id).litAt).toBe(5);
    expect(getReading(db, id, '2027-01-15')!.litAt).toBeNull();
    putOut(db, id, TODAY);
    expect(at(id)).toMatchObject({ litAt: null, count: 0 });
  });
  it('leave no record behind', () => {
    const id = saveReading(db, input(), []);
    lightLamp(db, id, '2027-01-10', 5);
    lightLamp(db, id, TODAY, 6);
    expect(db.select().from(readingLogs).all()).toHaveLength(1);
  });
  it('keep a count to carry on with', () => {
    const id = saveReading(db, input({ way: 'heart', times: 108 }), []);
    setCount(db, id, TODAY, 40);
    lightLamp(db, id, TODAY, 6);
    expect(at(id)).toMatchObject({ count: 40, litAt: 6 });
  });
});

describe('readings', () => {
  it('come on their days, or when read on another', () => {
    const id = saveReading(db, input({ daysMask: 16 }), []);
    expect([isForToday(at(id), TODAY), isForToday(at(id), '2027-01-15')]).toEqual([false, true]);
    lightLamp(db, id, TODAY, 1);
    expect(isForToday(at(id), TODAY)).toBe(true);
  });
  it('lead to the next one waiting in the same part of the day', () => {
    const [a, b, c] = [1, 2, 3].map(() => saveReading(db, input(), []));
    saveReading(db, input({ part: 'evening' }), []);
    lightLamp(db, b, TODAY, 1);
    expect(nextUp(getReadings(db, TODAY), at(a), TODAY)?.id).toBe(c);
    expect(nextUp(getReadings(db, TODAY), at(c), TODAY)?.id).toBe(a);
    lightLamp(db, a, TODAY, 1);
    expect(nextUp(getReadings(db, TODAY), at(c), TODAY)).toBeUndefined();
  });
  it('are counted on beads when short', () => {
    expect(isCounted(input({ times: 11 }))).toBe(true);
    expect(isCounted(input({ times: 11, words: 'x'.repeat(500) }))).toBe(false);
    expect(isCounted(input({ times: 11, way: 'pages' }))).toBe(false);
    expect(isCounted(input({ way: 'heart' }))).toBe(false);
  });
  it('keep saved pages in place without loading them', () => {
    const id = saveReading(db, input({ way: 'pages', words: 'left over' }), [
      page(1),
      page(2),
      page(3),
    ]);
    expect(at(id)).toMatchObject({ words: '', pages: 3 });
    setPage(db, id, 2);
    const [, two, three] = getReadingPages(db, id);
    saveReading(db, input({ way: 'pages' }), [three, page(4), two], id);
    expect([0, 1, 2, 3].map((n) => getReadingPage(db, id, n))).toEqual([
      'big3',
      'big4',
      'big2',
      undefined,
    ]);
    expect(at(id).page).toBe(2);
    saveReading(db, input({ way: 'pages' }), [getReadingPages(db, id)[0]], id);
    expect(at(id)).toMatchObject({ page: 0, pages: 1 });
    expect(describeReading(at(id))).toBe('From your book, 1 page');
    deleteReading(db, id);
    expect(getReadingPages(db, id)).toEqual([]);
  });
});

describe('devotion reminders', () => {
  const now = timeOn(TODAY, 300);
  const plan = () => planReminders(db, now).filter((r) => /^(reading|occasion)/.test(r.id));

  it('share a time, say no names, and stop once every lamp is lit', () => {
    const a = saveReading(db, input({ name: 'Secret', remind: 'notify' }), []);
    const b = saveReading(db, input({ name: 'Secret', remind: 'knock' }), []);
    saveReading(db, input(), []);
    expect(plan()).toHaveLength(14);
    expect(plan()[0]).toMatchObject({
      id: `reading:${TODAY}:390`,
      title: 'Time for your readings',
      alarm: { kind: 'due' },
    });
    expect(JSON.stringify(plan())).not.toContain('Secret');
    lightLamp(db, a, TODAY, 1);
    lightLamp(db, b, TODAY, 1);
    expect(plan()[0].id).toBe('reading:2027-01-15:390');
  });
  it('can be put off or seen', () => {
    saveReading(db, input({ remind: 'knock' }), []);
    const id = `reading:${TODAY}:390`;
    applyAnswer(db, { n: 1, id, action: 'snooze', at: timeOn(TODAY, 390) });
    expect(planReminders(db, timeOn(TODAY, 391))[0]).toMatchObject({ id, at: timeOn(TODAY, 400) });
    applyAnswer(db, { n: 2, id, action: 'done', at: timeOn(TODAY, 400) });
    expect(planReminders(db, timeOn(TODAY, 391))[0].id).not.toBe(id);
  });
  it('come for a festival, and never for a room without a door', () => {
    saveReading(db, input({ remind: 'notify' }), []);
    saveOccasion(db, {
      name: 'Pooja at home',
      day: '2027-01-24',
      minuteOfDay: 600,
      notices: 3,
      note: '',
    });
    expect(
      plan()
        .filter((r) => r.id.startsWith('occasion'))
        .map((r) => [r.title, r.body]),
    ).toEqual([
      ['Pooja at home is tomorrow', 'At 10:00 am'],
      ['Pooja at home is today', 'At 10:00 am'],
    ]);
    changeDevotionSettings(db, { room: false });
    expect(plan()).toEqual([]);
  });
});
