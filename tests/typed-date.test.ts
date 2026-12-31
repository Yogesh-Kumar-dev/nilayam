import { describe, expect, it } from 'vitest';

import { readDay, sayDay, typeDay, withSlashes } from '@/shared/lib/typed-date';

const read = (text: string) => readDay(text, 1850, 2026);

describe('typing a day', () => {
  it('puts the slashes in', () => {
    expect(withSlashes('15')).toBe('15');
    expect(withSlashes('150')).toBe('15/0');
    expect(withSlashes('15081972')).toBe('15/08/1972');
    expect(withSlashes('150819729')).toBe('15/08/1972');
    expect(withSlashes('1/')).toBe('01/');
    expect(withSlashes('15.08.1972')).toBe('15/08/1972');
  });

  it('lets someone go back and correct it', () => {
    expect(withSlashes('15/')).toBe('15/');
    expect(withSlashes('1/08/1972')).toBe('1/08/1972');
    expect(withSlashes('16/08/1972')).toBe('16/08/1972');
    expect(withSlashes('')).toBe('');
  });

  it('reads a day with or without the year', () => {
    expect(read('15/08/1972')).toEqual({ day: 15, month: 8, year: 1972 });
    expect(read('15/08')).toEqual({ day: 15, month: 8, year: null });
    expect(read('15/08/')).toEqual({ day: 15, month: 8, year: null });
    expect(read('29/02')).toEqual({ day: 29, month: 2, year: null });
    expect(read('29/02/1968')).toEqual({ day: 29, month: 2, year: 1968 });
  });

  it('refuses what is not a day', () => {
    for (const text of [
      '',
      '19',
      '19/1969',
      '31/04',
      '29/02/1969',
      '08/15/1972',
      '15/08/19',
      '00/01',
      '15/08/2027',
      '15/08/1700',
    ])
      expect(read(text)).toBeNull();
  });

  it('says it back and types it back', () => {
    const day = { day: 9, month: 1, year: 1969 };
    expect(sayDay(day)).toBe('9 January 1969');
    expect(read(typeDay(day))).toEqual(day);
    expect(typeDay({ ...day, year: null })).toBe('09/01');
  });
});
