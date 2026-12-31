import { expect, test } from 'vitest';

import { deities, USUAL_DEITY } from '@/shared/ui/characters/cast';
import { glassMoment } from '@/shared/ui/characters/deity-types';

test('Ganesha reminds unless someone else is chosen', () => {
  expect(USUAL_DEITY).toBe('ganesha');
});

test('each glass gets a different answer, and the goal its own, once', () => {
  const day = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => glassMoment(n, 8));
  expect(day.filter((m) => m === 'feast')).toHaveLength(1);
  expect(day[7]).toBe('feast');
  day.slice(1).forEach((m, i) => expect(m).not.toBe(day[i]));
});

test('every pose has eyes that can close, and only pieces with a place to turn', () => {
  for (const { poses, pivots, shut } of Object.values(deities)) {
    expect(shut).not.toBe('');
    for (const pose of Object.values(poses)) {
      const parts = pose.map(([part]) => part);
      expect(parts).toContain('eyes');
      for (const part of parts) if (part !== 'body') expect(pivots[part]).toBeDefined();
    }
  }
});
