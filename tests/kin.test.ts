import { describe, expect, it } from 'vitest';

import { countLines, drawHouse, HOUSE, spread } from '@/features/family/house';
import {
  floorsOf,
  readKin,
  relationOf,
  usualLinks,
  type Gender,
  type Link,
} from '@/features/family/kin';
import {
  facesOf,
  pathOf,
  project,
  standAt,
  standFor,
  type Paint,
} from '@/features/family/perspective';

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
  const called = (all: number[]) =>
    all.map((id) => ({ id, name: names[id] ?? 'x', bracket: null }));
  const house = drawHouse(kin, 1, called(ids), 338);
  const at = (name: string) => house.people.find((r) => r.id === n(name))!;

  it('has a floor for each generation', () => {
    expect(house.generations).toEqual([3, 2, 1, 0, -1]);
    expect(floorsOf(kin, 1, ids).get(n('cousin'))).toBe(0);
    expect(at('dad').floor).toBe(at('wmum').floor);
    expect(at('son').floor - at('you').floor).toBe(1);
    house.floors.slice(1).forEach((f, i) => expect(f.top).toBe(house.floors[i].end));
  });
  it('never puts two people in one place, or anyone outside', () => {
    for (const a of house.people) {
      expect(Math.abs(a.x) + a.width / 2).toBeLessThanOrEqual(house.width / 2);
      for (const b of house.people) {
        if (a.id < b.id && a.floor === b.floor)
          expect(Math.abs(a.x - b.x)).toBeGreaterThan((a.width + b.width) / 2 - 0.01);
      }
    }
  });
  it('is no wider than its fullest floor', () => {
    const floors = house.generations.map((_, floor) => {
      const on = house.people.filter((p) => p.floor === floor);
      const units = house.rooms.filter((r) => r.floor === floor && r.ids.length > 0);
      return on.reduce((sum, p) => sum + p.width, 0) + HOUSE.gap * (units.length - 1);
    });
    expect(house.width).toBeLessThanOrEqual(
      Math.max(338, Math.max(...floors) + HOUSE.side * 2) + 0.01,
    );
  });
  it('gives everyone a room, and fills each floor from wall to wall', () => {
    for (const p of house.people) {
      const room = house.rooms.find((r) => r.ids.includes(p.id))!;
      expect(room.floor).toBe(p.floor);
      expect(p.x - p.width / 2).toBeGreaterThanOrEqual(room.from - 0.01);
      expect(p.x + p.width / 2).toBeLessThanOrEqual(room.to + 0.01);
    }
    house.floors.forEach((_, floor) => {
      const on = house.rooms.filter((r) => r.floor === floor);
      expect(on[0].from).toBeCloseTo(-house.width / 2);
      expect(on[on.length - 1].to).toBeCloseTo(house.width / 2);
      on.slice(1).forEach((r, i) => expect(r.from).toBeCloseTo(on[i].to));
    });
  });
  it('makes room for the whole of a long name', () => {
    const long = { id: 1, name: 'Venkatasubrahmanyeswara Rao', bracket: null };
    const short = { id: 2, name: 'Ram', bracket: null };
    const two = drawHouse(readKin([partner(1, 2)]), 1, [long, short], 338);
    const [a, b] = [1, 2].map((id) => two.people.find((p) => p.id === id)!);
    expect(a.width).toBeGreaterThan(b.width);
    expect(Math.abs(a.x - b.x)).toBeCloseTo((a.width + b.width) / 2);
    const one = drawHouse(readKin([]), 2, [short], 338);
    expect(two.floors[0].end - two.floors[0].base).toBeGreaterThan(
      one.floors[0].end - one.floors[0].base,
    );
    expect(countLines('Venkatasubrahmanyeswara Rao', 13, a.width)).toBe(2);
    expect(countLines('Sri Ram', 13, 74)).toBe(1);
  });
  it('keeps couples together', () => {
    for (const [a, b] of [
      ['you', 'wife'],
      ['dad', 'mum'],
      ['wdad', 'wmum'],
      ['uncle', 'uncleWife'],
      ['brother', 'broWife'],
    ]) {
      expect(Math.abs(at(a).x - at(b).x)).toBeCloseTo((at(a).width + at(b).width) / 2);
    }
  });
  it('puts each on their own side, with children underneath', () => {
    expect(at('dad').x).toBeLessThan(at('wdad').x);
    const middle = (at('you').x + at('wife').x) / 2;
    expect(Math.abs((at('son').x + at('daughter').x) / 2 - middle)).toBeLessThan(HOUSE.person);
  });
  it('works for one person, and for someone with no links', () => {
    expect(drawHouse(readKin([]), 1, called([1]), 338)).toMatchObject({
      width: 338,
      generations: [0],
    });
    expect(drawHouse(readKin([]), 1, called([1, 2]), 338).people).toHaveLength(2);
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
    expect(drawHouse(odd, 1, called([1, 2, 3, 4, 5]), 338).people).toHaveLength(5);
    expect(relationOf(odd, 1, 5, () => 'f')).toBe('wife');
  });
  it('moves apart only what would overlap', () => {
    expect(spread([0, 0, 500], [100, 100, 100], 0)).toEqual([-50, 50, 500]);
  });
});

describe('looking into the house', () => {
  const someone = (id: number) => ({ id, name: `Person${id}`, bracket: null });
  const small = drawHouse(readKin([]), 1, [1, 2].map(someone), 338);
  const wide = drawHouse(
    readKin([]),
    1,
    Array.from({ length: 14 }, (_, i) => someone(i + 1)),
    338,
  );

  it('shows both ends of a house wider than the screen', () => {
    const stand = standFor(wide, 390);
    for (const side of [-1, 1]) {
      const { turn, shift } = standAt(stand, -side);
      const [x] = project(stand, turn, shift, [(side * wide.width) / 2, 300, 0]);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(390);
    }
    expect(standAt(stand, 0)).toMatchObject({ turn: 0 });
  });
  it('turns a small one without moving it away', () => {
    expect(Math.abs(standAt(standFor(small, 390), 1).shift)).toBeLessThan(20);
  });
  it('draws only the side that is in sight', () => {
    const stand = standFor(small, 390);
    const paint = Object.fromEntries(
      ['ceiling', 'floor', 'wall', 'front', 'outside', 'roof', 'slope', 'door'].map((k) => [k, k]),
    ) as Omit<Paint, 'room'>;
    const faces = facesOf(small, { ...paint, room: () => 'room' });
    const drawn = (look: number) => {
      const { turn, shift } = standAt(stand, look);
      return faces
        .filter((f) => f.side && pathOf(stand, turn, shift, f) !== 'M0 0')
        .map((f) => f.side);
    };
    expect(drawn(1)).toEqual([-1, -1]);
    expect(drawn(-1)).toEqual([1, 1]);
    expect(drawn(0)).toEqual([]);
  });
});
