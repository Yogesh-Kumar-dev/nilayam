import { describe, expect, it } from 'vitest';

import { areaOf, CLOSEST, within } from '@/shared/papers/crop';

const frame = { width: 200, height: 234 };
const group = { width: 2400, height: 1600 };
const still = { x: 0, y: 0, scale: 1 };

describe('cropping a photo', () => {
  it('starts with the middle, as tall as the photo', () => {
    const area = areaOf(still, group, frame);
    expect(area).toEqual({ originX: 516, originY: 0, width: 1368, height: 1600 });
  });

  it('follows the photo the way it was dragged', () => {
    // Dragging it right shows what is on its left.
    expect(areaOf({ ...still, x: 50 }, group, frame).originX).toBeLessThan(516);
    expect(areaOf({ ...still, x: 1000 }, group, frame).originX).toBe(0);
    expect(areaOf({ ...still, x: -1000 }, group, frame).originX).toBe(2400 - 1368);
  });

  it('takes a smaller part when closer, in the same shape', () => {
    const area = areaOf({ x: 0, y: 0, scale: 4 }, group, frame);
    expect(area.width).toBe(342);
    expect(area.width / area.height).toBeCloseTo(200 / 234, 2);
    expect(area.originX + area.width / 2).toBeCloseTo(1200, -1);
  });

  it('never leaves a gap or goes outside the photo', () => {
    for (const photo of [group, { width: 900, height: 2400 }, { width: 60, height: 50 }]) {
      for (const scale of [0.5, 1, 3, 50]) {
        for (const x of [-9999, 0, 9999]) {
          const a = areaOf({ x, y: -x, scale }, photo, frame);
          expect(a.originX).toBeGreaterThanOrEqual(0);
          expect(a.originY).toBeGreaterThanOrEqual(0);
          expect(a.originX + a.width).toBeLessThanOrEqual(photo.width);
          expect(a.originY + a.height).toBeLessThanOrEqual(photo.height);
        }
      }
    }
    expect(within({ ...still, scale: 50 }, group, frame).scale).toBe(CLOSEST);
  });
});
