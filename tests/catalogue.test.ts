import { describe, expect, it } from 'vitest';

import { dishArt } from '@/features/meals/art/dishes';
import { pairingArt } from '@/features/meals/art/pairings';
import { plateLayers } from '@/features/meals/art/plate';
import { dishes } from '@/features/meals/seed/dishes';
import { curries, sides } from '@/features/meals/seed/pairings';

const pairings = [...sides, ...curries];
const pairingIds = new Set(pairings.map((p) => p.id));

describe('catalogue data', () => {
  it('has no repeated ids', () => {
    expect(new Set(dishes.map((d) => d.id)).size).toBe(dishes.length);
    expect(pairingIds.size).toBe(pairings.length);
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

  it('tags every egg dish and curry with egg', () => {
    for (const item of [...dishes, ...curries]) {
      if (item.diet === 'egg') expect(item.allergens, item.id).toContain('egg');
    }
  });

  it('has exactly one drawing for each dish and pairing', () => {
    expect(Object.keys(dishArt).sort()).toEqual(dishes.map((d) => d.id).sort());
    expect(Object.keys(pairingArt).sort()).toEqual([...pairingIds].sort());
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
});
