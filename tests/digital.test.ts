import { beforeEach, describe, expect, it } from 'vitest';

import {
  deleteLimit,
  getLimits,
  saveLimit,
  setLimitOn,
  timeLeft,
  toWatch,
} from '@/features/digital/limits';
import { compare, edgesFor, toDays } from '@/features/digital/screen-time';
import { formatSpan, timeOn } from '@/shared/lib/dates';
import type { Spent } from '@/shared/usage/types';

import { createTestDb } from './db';

const MIN = 60_000;
const clip = { app: 'a.clip', name: 'Clipster', minutes: 45, daysMask: 127 };

describe('limits', () => {
  let db: ReturnType<typeof createTestDb>;
  beforeEach(() => {
    db = createTestDb();
  });

  it('keeps one limit for each app, and saving turns it back on', () => {
    saveLimit(db, clip);
    setLimitOn(db, clip.app, false);
    expect(toWatch(getLimits(db))).toEqual([]);
    saveLimit(db, { ...clip, minutes: 30 });
    expect(getLimits(db)).toHaveLength(1);
    expect(toWatch(getLimits(db))).toEqual([
      { app: 'a.clip', name: 'Clipster', minutes: 30, days: 127, cover: false },
    ]);
    deleteLimit(db, clip.app);
    expect(getLimits(db)).toEqual([]);
  });

  it('covers an app only when asked', () => {
    saveLimit(db, { ...clip, cover: true });
    expect(toWatch(getLimits(db))[0].cover).toBe(true);
    saveLimit(db, clip);
    expect(toWatch(getLimits(db))[0].cover).toBe(false);
  });

  it('refuses a limit without days or time', () => {
    expect(() => saveLimit(db, { ...clip, daysMask: 0 })).toThrow();
    expect(() => saveLimit(db, { ...clip, minutes: 0 })).toThrow();
  });

  it('knows how much is left, only on its days', () => {
    saveLimit(db, { ...clip, daysMask: 0b0000001 });
    const [limit] = getLimits(db);
    expect(timeLeft(limit, 20 * MIN, 0)).toBe(25 * MIN);
    expect(timeLeft(limit, 50 * MIN, 0)).toBe(0);
    expect(timeLeft(limit, 20 * MIN, 1)).toBeNull();
    expect(timeLeft(undefined, 20 * MIN, 0)).toBeNull();
  });
});

describe('screen time', () => {
  const today = '2026-12-30';
  const now = timeOn(today, 15 * 60);

  it('asks for a week, with this time yesterday as an extra edge', () => {
    const edges = edgesFor(today, now);
    expect(edges).toHaveLength(9);
    expect(edges).toEqual([...edges].sort((a, b) => a - b));
    expect(edges[0]).toBe(timeOn('2026-12-24', 0));
    expect(edges[6]).toBe(timeOn('2026-12-29', 15 * 60));
    expect(edges[7]).toBe(timeOn(today, 0));
    expect(edges[8]).toBe(timeOn('2026-12-31', 0));
  });

  it('puts yesterday back together and leaves out unnamed helpers', () => {
    const spans: Spent[] = [{}, {}, {}, {}, {}, { a: 10 * MIN }, { a: 5 * MIN, helper: 90 * MIN }, { b: 3 * MIN, a: 4 * MIN }];
    const { days, byNowYesterday } = toDays(today, spans, [
      { app: 'a', name: 'A' },
      { app: 'b', name: 'B' },
    ]);
    expect(days.map((d) => d.day)[5]).toBe('2026-12-29');
    expect(days[5].total).toBe(15 * MIN);
    expect(byNowYesterday).toBe(10 * MIN);
    expect(days[6].apps.map((x) => x.name)).toEqual(['A', 'B']);
    expect(days[6].total).toBe(7 * MIN);
  });

  it('says times and differences in words', () => {
    expect(formatSpan(134 * MIN)).toBe('2 hr 14 min');
    expect(formatSpan(60 * MIN)).toBe('1 hr');
    expect(formatSpan(20_000)).toBe('Under 1 min');
    expect(formatSpan(0)).toBe('0 min');
    expect(compare(60 * MIN, 114 * MIN)).toBe('54 min less than this time yesterday');
    expect(compare(60 * MIN, 0)).toBeNull();
  });
});
