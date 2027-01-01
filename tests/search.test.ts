import { beforeEach, describe, expect, it } from 'vitest';

import { getCatalogue, searchDishes } from '@/features/meals/search';
import { seedMeals } from '@/features/meals/seed';
import type { SyncDb } from '@/shared/db/types';

import { createTestDb } from './db';

let db: SyncDb;
beforeEach(() => {
  db = createTestDb();
  seedMeals(db);
});
const find = (query: string) => searchDishes(getCatalogue(db), query).map((l) => l.card.id);

describe('searching all dishes', () => {
  it('lists each dish once, with every meal it is for', () => {
    const all = getCatalogue(db);
    expect(new Set(all.map((l) => l.card.id)).size).toBe(all.length);
    expect(all.find((l) => l.card.id === 'lemon-rice')?.where).toEqual(['Breakfast', 'Lunch', 'Dinner']);
    expect(all.find((l) => l.card.id === 'curd')).toMatchObject({ side: true, where: ['Sides'] });
  });

  it.each([
    ['idli', 'idli'],
    ['IDLY ', 'idli'],
    ['ఇడ్లీ', 'idli'],
    ['dosha', 'plain-dosa'],
    ['poori', 'puri'],
    ['wada', 'alasanda-vada'],
    ['uttapam', 'uttapam'],
    ['sambhar', 'sambar'],
    ['charu', 'rasam'],
    ['rasam', 'rasam'],
    ['mealmaker', 'meal-maker-curry'],
    ['dosa masala', 'masala-dosa'],
    ['brinjal', 'vankaya-kura'],
    ['mulakkada', 'munakkada-curry'],
    ['munakkada', 'munakkada-curry'],
    ['drumstick', 'munakkada-curry'],
    ['anapakaya', 'sorakaya-pulusu'],
    ['sorakaya', 'sorakaya-pulusu'],
    ['chepala vepudu', 'chepala-vepudu'],
    ['dappalam', 'mukkala-pulusu'],
    ['mushroom', 'mushroom-fry'],
    ['dosakai meal maker', 'dosakaya-meal-maker'],
    ['aratipandu', 'banana'],
    ['mosambi', 'sweet-lime'],
    ['jamakaya', 'guava'],
    ['sangati', 'ragi-sangati'],
    ['anapakai', 'sorakaya-pulusu'],
    ['vankaya kura', 'vankaya-kura'],
    ['baingan', 'baingan-bharta'],
    ['fish', 'chepala-vepudu'],
  ])('finds %s', (query, id) => {
    expect(find(query)).toContain(id);
  });

  it('puts names before descriptions', () => {
    const found = find('rice');
    expect(found).toContain('idli');
    expect(found.indexOf('lemon-rice')).toBeLessThan(found.indexOf('idli'));
  });

  it('puts whole words first', () => {
    const found = find('dosa');
    expect(found.indexOf('masala-dosa')).toBeLessThan(found.indexOf('dosakaya-pappu'));
  });

  it('does not take the middle of a short word', () => {
    expect(find('egg')).not.toContain('veg-biryani');
  });

  it('finds nothing for nothing', () => {
    expect(find(' . ')).toEqual([]);
    expect(find('xyzzy')).toEqual([]);
  });
});
