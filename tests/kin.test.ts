import { describe, expect, it } from 'vitest';

import { drawHouse, HOUSE, spread } from '@/features/family/house';
import {
  floorsOf,
  readKin,
  relationOf,
  usualLinks,
  type Gender,
  type Link,
} from '@/features/family/kin';

const parent = (a: number, b: number): Link => ({ a, b, kind: 'parent' });
const partner = (a: number, b: number): Link => ({ a, b, kind: 'partner' });
const names = [
  '',
  'you',
  'wife',
  'son',
  'daughter',
  'dad',
  'mum',
  'brother',
  'wdad',
  'wmum',
  'wbro',
  'grandpa',
  'grandma',
  'uncle',
  'uncleWife',
  'cousin',
  'nephew',
  'cousinWife',
  'greatGrandma',
  'wGrandpa',
  'broWife',
  'greatUncle',
];
const n = (name: string) => names.indexOf(name);
const women = [
  'wife',
  'daughter',
  'mum',
  'wmum',
  'grandma',
  'uncleWife',
  'cousinWife',
  'greatGrandma',
  'broWife',
].map(n);
const gender = (id: number): Gender => (women.includes(id) ? 'f' : 'm');
const L = (...rows: [string, string][]) => rows.map(([a, b]) => parent(n(a), n(b)));
const links: Link[] = [
  partner(n('you'), n('wife')),
  partner(n('brother'), n('broWife')),
  partner(n('cousin'), n('cousinWife')),
  ...L(
    ['you', 'son'],
    ['wife', 'son'],
    ['you', 'daughter'],
    ['wife', 'daughter'],
    ['dad', 'you'],
    ['mum', 'you'],
    ['dad', 'brother'],
    ['mum', 'brother'],
    ['wdad', 'wife'],
    ['wmum', 'wife'],
    ['wdad', 'wbro'],
    ['wmum', 'wbro'],
    ['grandpa', 'dad'],
    ['grandma', 'dad'],
    ['grandpa', 'uncle'],
    ['grandma', 'uncle'],
    ['uncle', 'cousin'],
    ['uncleWife', 'cousin'],
    ['brother', 'nephew'],
    ['broWife', 'nephew'],
    ['greatGrandma', 'grandpa'],
    ['greatGrandma', 'greatUncle'],
    ['wGrandpa', 'wdad'],
  ),
];
const kin = readKin(links);
const ids = names.map((_, i) => i).slice(1);

describe('relations', () => {
  it('are worked out from parents and partners alone', () => {
    const said = Object.fromEntries(ids.map((id) => [names[id], relationOf(kin, 1, id, gender)]));
    expect(said).toEqual({
      you: 'you',
      wife: 'wife',
      son: 'son',
      daughter: 'daughter',
      dad: 'father',
      mum: 'mother',
      brother: 'brother',
      wdad: 'father-in-law',
      wmum: 'mother-in-law',
      wbro: 'brother-in-law',
      grandpa: 'grandfather',
      grandma: 'grandmother',
      uncle: 'uncle',
      uncleWife: 'aunt',
      cousin: 'cousin',
      nephew: 'nephew',
      cousinWife: 'cousin’s wife',
      greatGrandma: 'great-grandmother',
      wGrandpa: 'wife’s grandfather',
      broWife: 'sister-in-law',
      greatUncle: 'great-uncle',
    });
  });
  it('don’t guess what nobody said', () => {
    expect(relationOf(readKin([parent(2, 1)]), 1, 2, () => null)).toBe('parent');
    expect(relationOf(readKin([]), 1, 2, () => null)).toBe('family');
  });
  it('know steps from parents', () => {
    const k = readKin([parent(2, 1), partner(2, 3), parent(3, 4), partner(1, 5), parent(5, 6)]);
    expect([3, 6].map((id) => relationOf(k, 1, id, () => 'f'))).toEqual([
      'stepmother',
      'stepdaughter',
    ]);
  });
  it('hold for brothers whose parents aren’t there', () => {
    const k = readKin([
      { a: 2, b: 1, kind: 'sibling' },
      { a: 3, b: 2, kind: 'sibling' },
    ]);
    expect(relationOf(k, 1, 3, () => 'm')).toBe('brother');
    // A father for one is the father of all of them.
    expect(usualLinks(k, 'father', 1).children.sort()).toEqual([1, 2, 3]);
  });
});

describe('usual links', () => {
  it('give a child both parents, and a sister the same ones', () => {
    expect(usualLinks(kin, 'daughter', 1).parents).toEqual([1, 2]);
    expect(usualLinks(kin, 'sister', 1).parents).toEqual([n('dad'), n('mum')]);
    expect(usualLinks(readKin([]), 'sister', 1)).toMatchObject({ parents: [], siblings: [1] });
    expect(usualLinks(readKin([parent(1, 3)]), 'wife', 1)).toMatchObject({
      partners: [1],
      children: [3],
    });
  });
});

describe('the house', () => {
  const house = drawHouse(kin, 1, ids, 358);
  const at = (name: string) => house.rooms.find((r) => r.id === n(name))!;

  it('has a floor for each generation', () => {
    expect(house.floors).toEqual([3, 2, 1, 0, -1]);
    expect(floorsOf(kin, 1, ids).get(n('cousin'))).toBe(0);
    expect(at('dad').y).toBe(at('wmum').y);
    expect(at('son').y - at('you').y).toBe(HOUSE.floor);
  });
  it('never puts two people in one place, or anyone outside', () => {
    for (const a of house.rooms) {
      expect(a.x - HOUSE.person / 2).toBeGreaterThanOrEqual(0);
      expect(a.x + HOUSE.person / 2).toBeLessThanOrEqual(house.width);
      for (const b of house.rooms) {
        if (a.id < b.id && a.y === b.y)
          expect(Math.abs(a.x - b.x)).toBeGreaterThan(HOUSE.person - 0.01);
      }
    }
  });
  it('keeps couples together', () => {
    for (const [a, b] of [
      ['you', 'wife'],
      ['dad', 'mum'],
      ['wdad', 'wmum'],
      ['uncle', 'uncleWife'],
      ['brother', 'broWife'],
    ]) {
      expect(Math.abs(at(a).x - at(b).x)).toBeCloseTo(HOUSE.person);
    }
  });
  it('puts each on their own side, with children underneath', () => {
    expect(at('dad').x).toBeLessThan(at('wdad').x);
    const middle = (at('you').x + at('wife').x) / 2;
    expect(Math.abs((at('son').x + at('daughter').x) / 2 - middle)).toBeLessThan(HOUSE.person);
  });
  it('works for one person, and for someone with no links', () => {
    expect(drawHouse(readKin([]), 1, [1], 358)).toMatchObject({
      width: 358,
      lines: [],
      floors: [0],
    });
    expect(drawHouse(readKin([]), 1, [1, 2], 358).rooms).toHaveLength(2);
  });
  it('survives a marriage across generations', () => {
    // You marry your father's sister's daughter, and she your mother's brother.
    const odd = readKin([
      parent(2, 1),
      parent(3, 2),
      parent(3, 4),
      parent(4, 5),
      partner(1, 5),
      partner(2, 4),
      partner(5, 3),
    ]);
    expect(drawHouse(odd, 1, [1, 2, 3, 4, 5], 358).rooms).toHaveLength(5);
    expect(relationOf(odd, 1, 5, () => 'f')).toBe('wife');
  });
  it('moves apart only what would overlap', () => {
    expect(spread([0, 0, 500], [100, 100, 100], 0)).toEqual([-50, 50, 500]);
  });
});
