import { describe, expect, it } from 'vitest';

import { listBeside } from '@/features/meals/plan/describe';
import { EVERY_DAY, formatDays } from '@/shared/lib/dates';
import { neighbours } from '@/shared/ui/rooms/geometry';

describe('words on screen', () => {
  it('names a set of days', () => {
    expect(formatDays(EVERY_DAY)).toBe('Every day');
    expect(formatDays(0b0011111)).toBe('Monday to Friday');
    expect(formatDays(0b1100000)).toBe('Weekends');
    expect(formatDays(0b0010101)).toBe('Mon, Wed, Fri');
  });

  it('lists what goes beside a dish', () => {
    expect(listBeside([{ name: 'Rice', other: '' }, { name: 'Rasam', other: '' }])).toBe('Rice, rasam');
    expect(listBeside([])).toBe('On its own');
  });
});

describe('side doors', () => {
  it('reaches every other room from each of three', () => {
    for (const i of [0, 1, 2]) {
      const { left, right } = neighbours(i, 3);
      expect(new Set([i, left, right])).toEqual(new Set([0, 1, 2]));
    }
  });

  it('puts a window where a second door would be', () => {
    expect(neighbours(0, 2)).toEqual({ left: null, right: 1, ahead: null });
    expect(neighbours(1, 2)).toEqual({ left: 0, right: null, ahead: null });
  });

  it('put the fourth room straight ahead', () => {
    expect(neighbours(0, 4)).toEqual({ left: 3, right: 1, ahead: 2 });
    expect(neighbours(3, 4)).toEqual({ left: 2, right: 0, ahead: 1 });
  });
});
