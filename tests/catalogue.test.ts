import { describe, expect, it } from 'vitest';

import { dishArt } from '@/features/meals/art/dishes';
import { pairingArt } from '@/features/meals/art/pairings';
import { dishLayers, plateLayers } from '@/features/meals/art/plate';
import { boundsOf } from '@/features/meals/art/shapes';
import { ringFor, thaliParts } from '@/features/meals/art/thali';
import { MAX_DISHES } from '@/features/meals/constants';
import { dishes } from '@/features/meals/seed/dishes';
import { curries, sides } from '@/features/meals/seed/pairings';
import { telugu } from '@/features/meals/seed/telugu';

const pairings = [...sides, ...curries];
const pairingIds = new Set(pairings.map((p) => p.id));

describe('catalogue data', () => {
  it('has no repeated ids', () => {
    expect(new Set(dishes.map((d) => d.id)).size).toBe(dishes.length);
    expect(pairingIds.size).toBe(pairings.length);
  });

  it('has a Telugu name for everything, and for nothing else', () => {
    const ids = [...dishes, ...pairings].map((d) => d.id);
    // One list of names serves both, so an id can't be a dish and a side at once.
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(telugu).sort()).toEqual([...ids].sort());
    for (const [id, name] of Object.entries(telugu)) {
      expect(name, id).toMatch(/^[\u0C00-\u0C7F]+( [\u0C00-\u0C7F]+)*$/);
    }
  });

  it('only pairs dishes with pairings that exist, once each', () => {
    for (const dish of dishes) {
      expect(dish.extras.filter((id) => !pairingIds.has(id)), dish.id).toEqual([]);
      expect(new Set(dish.extras).size, dish.id).toBe(dish.extras.length);
      expect(dish.defaults.length, dish.id).toBeLessThanOrEqual(2);
    }
  });

  it('has at least seven choices for every meal, vegetarian only included', () => {
    const veg = dishes.filter((d) => d.diet === 'veg' && !d.isBase);
    for (const meal of ['breakfast', 'snack'] as const) {
      expect(veg.filter((d) => d.meals.includes(meal)).length).toBeGreaterThanOrEqual(7);
    }
    expect(curries.filter((c) => c.diet === 'veg').length).toBeGreaterThanOrEqual(7);
  });

  it('has exactly one drawing for each dish and pairing', () => {
    expect(Object.keys(dishArt).sort()).toEqual(dishes.map((d) => d.id).sort());
    expect(Object.keys(pairingArt).sort()).toEqual([...pairingIds].sort());
  });
});

describe('a plate with several dishes', () => {
  const sides = ['rasam', 'curd', 'avakaya', 'vadiyalu', 'appadam', 'raita', 'kandi-podi'];

  it('has room for every dish and side, with none on top of another', () => {
    for (let d = 1; d <= MAX_DISHES + 2; d++) {
      for (let s = 0; s <= sides.length; s++) {
        const ring = ringFor(d, s);
        expect(ring).toHaveLength(d + s);
        ring.forEach((a, i) => {
          expect(a.r).toBeGreaterThan(8);
          expect(Math.hypot(a.x - 100, a.y - 100) + a.r).toBeLessThan(90);
          ring.slice(i + 1).forEach((b) => {
            expect(Math.hypot(a.x - b.x, a.y - b.y), `${d} and ${s}`).toBeGreaterThan(a.r + b.r);
          });
        });
      }
    }
  });

  it('draws each of them', () => {
    const cooked = [
      { kind: 'curry', id: 'tomato-pappu' },
      { kind: 'curry', id: 'bendakaya-fry' },
      { kind: 'dish', id: 'garelu' },
    ] as const;
    const parts = thaliParts(['rice'], cooked, sides);
    // The middle, two bowls, a small plate with its food, and the sides.
    expect(parts).toHaveLength(1 + 2 + 2 + sides.length);
    expect(parts.every((p) => p.layers.length > 0 && p.scale > 0)).toBe(true);
  });

  it('knows how large each drawing is', () => {
    for (const { id } of dishes) {
      const box = boundsOf(dishLayers([id]));
      expect(box.left, id).toBeGreaterThanOrEqual(0);
      expect(box.top, id).toBeGreaterThanOrEqual(0);
      expect(box.right, id).toBeLessThanOrEqual(200);
      expect(box.bottom, id).toBeLessThanOrEqual(200);
      expect(box.right - box.left, id).toBeGreaterThan(50);
      expect(box.bottom - box.top, id).toBeGreaterThan(50);
    }
  });
});

describe('plateLayers', () => {
  it('draws a dish differently for each pairing', () => {
    expect(plateLayers(['idli'], ['sambar'])).not.toEqual(plateLayers(['idli'], ['allam-chutney']));
  });

  it('draws rice and roti together for "Both"', () => {
    const both = plateLayers(['rice', 'roti'], ['rajma']);
    expect(both).not.toEqual(plateLayers(['rice'], ['rajma']));
    expect(both).not.toEqual(plateLayers(['roti'], ['rajma']));
  });

  it('draws everything that was chosen, however much it is', () => {
    const inBowls = (dishIds: string[], ids: string[]) =>
      (plateLayers(dishIds, ids).length - plateLayers(dishIds, []).length) / 3;
    for (const dish of dishes) {
      const all = [...(dish.isBase ? ['gutti-vankaya'] : []), ...dish.extras];
      for (let n = 1; n <= all.length; n++) {
        expect(inBowls([dish.id], all.slice(0, n)), dish.id).toBe(n);
      }
    }
    // Everything rice and roti offer between them.
    const extras = new Set(dishes.filter((d) => d.isBase).flatMap((d) => d.extras));
    const most = ['gutti-vankaya', ...extras];
    expect(inBowls(['rice', 'roti'], most)).toBe(most.length);
  });
});
