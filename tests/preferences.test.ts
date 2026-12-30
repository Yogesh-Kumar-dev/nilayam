import { beforeEach, describe, expect, it } from 'vitest';

import {
  clearPreference,
  getDeck,
  getNevers,
  getPicks,
  restoreNever,
  saveLike,
  saveNever,
  setNeverReason,
} from '@/features/meals/preferences';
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

  it('keep rice and roti as two bases for "Both"', () => {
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
