import { beforeEach, describe, expect, it, vi } from 'vitest';

import { saveOccasion } from '@/features/devotion/occasions';
import {
  addReads,
  deleteReading,
  describeCount,
  describeReading,
  getDaysRead,
  getReading,
  getReadingPage,
  getReadingPages,
  getReadings,
  isCounted,
  nextUp,
  saveReading,
  setPage,
  type ReadingInput,
} from '@/features/devotion/readings';
import { readingLogs } from '@/features/devotion/schema';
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
  remind: 'no',
  minuteOfDay: 390,
  ...o,
});
let db: ReturnType<typeof createTestDb>;
const at = (id: number) => getReading(db, id, TODAY)!;
beforeEach(() => {
  db = createTestDb();
});

describe('the count', () => {
  const YESTERDAY = '2027-01-13';
  it('goes up only by reading, for the day and in all', () => {
    const id = saveReading(db, input(), []);
    expect(at(id)).toMatchObject({ count: 0, total: 0, litAt: null });
    addReads(db, id, YESTERDAY, 40, 1);
    addReads(db, id, TODAY, 1, 5);
    addReads(db, id, TODAY, 2, 6);
    expect(at(id)).toMatchObject({ count: 3, total: 43, litAt: 6 });
    // Nothing takes any back.
    addReads(db, id, TODAY, 0, 7);
    addReads(db, id, TODAY, -2, 7);
    expect(at(id)).toMatchObject({ count: 3, total: 43, litAt: 6 });
    expect(getReading(db, id, '2027-01-15')).toMatchObject({ count: 0, total: 43 });
  });
  it('keeps every day, latest first', () => {
    const id = saveReading(db, input(), []);
    addReads(db, id, '2026-06-01', 108, 1);
    addReads(db, id, TODAY, 2, 2);
    expect(getDaysRead(db, id)).toEqual([
      { day: TODAY, count: 2 },
      { day: '2026-06-01', count: 108 },
    ]);
    expect(getDaysRead(db, id, 1)).toHaveLength(1);
  });
  it('stays when the reading is changed, and goes when it is deleted', () => {
    const id = saveReading(db, input(), []);
    addReads(db, id, TODAY, 5, 1);
    saveReading(db, input({ name: 'Another name', way: 'heart' }), [], id);
    expect(at(id)).toMatchObject({ name: 'Another name', count: 5 });
    deleteReading(db, id);
    expect(db.select().from(readingLogs).all()).toEqual([]);
  });
  it('takes a lamp lit before there was a count as once', () => {
    const id = saveReading(db, input(), []);
    db.insert(readingLogs).values({ readingId: id, day: TODAY, litAt: 5 }).run();
    expect(at(id)).toMatchObject({ count: 1, total: 1 });
    addReads(db, id, TODAY, 1, 6);
    expect(at(id)).toMatchObject({ count: 2, total: 2 });
  });
  it('is said in words', () => {
    expect(
      [
        { count: 0, total: 0 },
        { count: 1, total: 1 },
        { count: 3, total: 12_500 },
        { count: 0, total: 128 },
      ].map(describeCount),
    ).toEqual(['', '1 time today', '3 times today, 12,500 total', '128 times total']);
  });
});

describe('readings', () => {
  it('lead to the next one not read yet', () => {
    const [a, b, c] = [1, 2, 3].map(() => saveReading(db, input(), []));
    const next = (id: number) => nextUp(getReadings(db, TODAY), at(id))?.id;
    addReads(db, b, TODAY, 1, 1);
    expect([next(a), next(c)]).toEqual([c, a]);
    addReads(db, a, TODAY, 1, 1);
    expect(next(c)).toBeUndefined();
  });
  it('are counted on beads when short', () => {
    expect(isCounted(input())).toBe(true);
    expect(isCounted(input({ way: 'heart' }))).toBe(true);
    expect(isCounted(input({ words: 'x'.repeat(500) }))).toBe(false);
    expect(isCounted(input({ way: 'pages' }))).toBe(false);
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

  it('share a time, say no names, and stop once every one is read', () => {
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
    addReads(db, a, TODAY, 1, 1);
    addReads(db, b, TODAY, 1, 1);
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
  });
});
