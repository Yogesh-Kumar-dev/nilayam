import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  clearPreference,
  getDeck,
  getLastAlong,
  getNevers,
  getPicks,
  restoreNever,
  saveLike,
  saveNever,
  setNeverReason,
} from '@/features/meals/preferences';
import { mealFromCard, toggleBase } from '@/features/meals/plan/fill';
import { dishPreferencePairings } from '@/features/meals/schema';
import { seedMeals } from '@/features/meals/seed';
import { getDiet, setDiet } from '@/shared/profile/diet';

import { createTestDb } from './db';

const idli = { kind: 'dish', id: 'idli' } as const;
const rajma = { kind: 'curry', id: 'rajma' } as const;
const biryani = { kind: 'dish', id: 'veg-biryani' } as const;

let db: ReturnType<typeof createTestDb>;
beforeEach(() => {
  db = createTestDb();
  seedMeals(db);
});

const deckIds = (meal: Parameters<typeof getDeck>[1]) =>
  getDeck(db, meal, 'nonveg').map((c) => c.id);
const chosen = (card: { options: { id: string; isDefault: boolean }[] }) =>
  card.options.filter((o) => o.isDefault).map((o) => o.id);

describe('likes', () => {
  it('leave the deck and keep the chosen sides', () => {
    saveLike(db, 'breakfast', idli, ['allam-chutney']);
    expect(deckIds('breakfast')).not.toContain('idli');
    const [pick] = getPicks(db, 'nonveg').breakfast;
    expect(pick.id).toBe('idli');
    expect(chosen(pick)).toEqual(['allam-chutney']);
  });

  it('keep rice and roti as two bases when both are chosen', () => {
    saveLike(db, 'lunch', rajma, ['rice', 'roti']);
    expect(chosen(getPicks(db, 'nonveg').lunch[0])).toEqual(['rice', 'roti']);
  });

  it('count for one meal only', () => {
    saveLike(db, 'lunch', rajma, ['rice']);
    expect(deckIds('dinner')).toContain('rajma');
    expect(getPicks(db, 'nonveg').dinner).toHaveLength(0);
  });

  it('can be saved with no sides, but a curry needs a base', () => {
    saveLike(db, 'breakfast', idli, []);
    expect(chosen(getPicks(db, 'nonveg').breakfast[0])).toEqual([]);
    expect(() => saveLike(db, 'lunch', rajma, [])).toThrow();
    expect(deckIds('lunch')).toContain('rajma');
  });

  it('replace the earlier choice when saved again', () => {
    saveLike(db, 'breakfast', idli, ['sambar']);
    saveLike(db, 'breakfast', idli, ['tomato-chutney']);
    expect(chosen(getPicks(db, 'nonveg').breakfast[0])).toEqual(['tomato-chutney']);
    expect(db.select().from(dishPreferencePairings).all()).toHaveLength(1);
  });
});

describe('rice and roti', () => {
  it('can be chosen together, and one always stays', () => {
    expect(toggleBase(['roti'], 'rice')).toEqual(['rice', 'roti']);
    expect(toggleBase(['rice', 'roti'], 'rice')).toEqual(['roti']);
    expect(toggleBase(['roti'], 'roti')).toEqual(['roti']);
  });
});

describe('what goes along with a curry', () => {
  it('is kept with the pick and lands on the plate', () => {
    saveLike(db, 'lunch', rajma, ['rice'], ['rasam', 'curd']);
    const [pick] = getPicks(db, 'nonveg').lunch;
    expect(mealFromCard(pick)).toEqual({ dishIds: ['rice'], mainId: 'rajma', extraIds: ['rasam', 'curd'] });
    expect(getPicks(db, 'nonveg').dinner).toHaveLength(0);
  });

  it('leaves chaaru out with roti alone, but not curd', () => {
    saveLike(db, 'dinner', rajma, ['roti'], ['rasam', 'curd']);
    expect(mealFromCard(getPicks(db, 'nonveg').dinner[0]).extraIds).toEqual(['curd']);
  });

  it('starts the next card the same, but takes chaaru from the last curry that isn’t runny', () => {
    expect(getLastAlong(db, 'lunch')).toEqual([]);
    saveLike(db, 'lunch', rajma, ['rice'], ['rasam']);
    saveLike(db, 'lunch', { kind: 'curry', id: 'sambar' }, ['rice'], ['curd']);
    expect(getLastAlong(db, 'lunch')).toEqual(['rasam', 'curd']);
    expect(getLastAlong(db, 'dinner')).toEqual([]);
  });
});

describe('nevers', () => {
  it.each([rajma, biryani])('hide $id at every meal', (card) => {
    saveNever(db, 'lunch', card);
    expect(deckIds('lunch')).not.toContain(card.id);
    expect(deckIds('dinner')).not.toContain(card.id);
  });

  it('hide an earlier like at another meal, and bring it back when restored', () => {
    saveLike(db, 'dinner', rajma, ['roti']);
    saveNever(db, 'lunch', rajma);
    expect(getPicks(db, 'nonveg').dinner).toHaveLength(0);
    restoreNever(db, rajma);
    expect(getPicks(db, 'nonveg').dinner).toHaveLength(1);
    expect(deckIds('lunch')).toContain('rajma');
  });

  it('keep an optional reason', () => {
    saveNever(db, 'lunch', rajma);
    expect(getNevers(db)).toMatchObject([{ card: { id: 'rajma' }, reason: null }]);
    setNeverReason(db, 'lunch', rajma, 'heavy');
    expect(getNevers(db)).toMatchObject([{ meals: ['lunch'], reason: 'heavy' }]);
  });
});

describe('kept for later', () => {
  afterEach(() => vi.useRealTimers());

  it('stays away for four weeks, then returns to the deck', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 31, 12) });
    saveNever(db, 'breakfast', idli);
    setNeverReason(db, 'breakfast', idli, 'later');
    expect(deckIds('breakfast')).not.toContain('idli');
    expect(getNevers(db)[0].backAt).toBe(new Date(2027, 0, 28, 12).getTime());

    vi.setSystemTime(new Date(2027, 0, 28, 13));
    expect(deckIds('breakfast')).toContain('idli');
    expect(getNevers(db)).toEqual([]);
    saveLike(db, 'breakfast', idli, []);
    expect(getPicks(db, 'nonveg').breakfast).toHaveLength(1);
  });

  it('never brings back a dish with any other reason', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 31, 12) });
    saveNever(db, 'breakfast', idli);
    setNeverReason(db, 'breakfast', idli, 'taste');
    vi.setSystemTime(new Date(2028, 0, 1));
    expect(deckIds('breakfast')).not.toContain('idli');
  });
});

describe('undo', () => {
  it('puts the card back in the same place', () => {
    const before = deckIds('breakfast');
    saveLike(db, 'breakfast', idli, ['sambar']);
    clearPreference(db, 'breakfast', idli);
    saveNever(db, 'breakfast', idli);
    clearPreference(db, 'breakfast', idli);
    expect(deckIds('breakfast')).toEqual(before);
    expect(getNevers(db)).toEqual([]);
  });
});

describe('diet', () => {
  it('starts with everything and remembers a change', () => {
    expect(getDiet(db)).toBe('nonveg');
    setDiet(db, 'veg');
    expect(getDiet(db)).toBe('veg');
  });

  it('filters decks and picks', () => {
    const diets = (diet: 'veg' | 'egg') => new Set(getDeck(db, 'lunch', diet).map((c) => c.diet));
    expect(diets('veg')).toEqual(new Set(['veg']));
    expect(diets('egg')).toEqual(new Set(['veg', 'egg']));
    saveLike(db, 'lunch', { kind: 'curry', id: 'kodi-kura' }, ['rice']);
    expect(getPicks(db, 'veg').lunch).toHaveLength(0);
    expect(getPicks(db, 'nonveg').lunch).toHaveLength(1);
  });
});
