import { describe, expect, it } from 'vitest';

import {
  fitAs,
  floorFor,
  floorsOf,
  hasRoomFor,
  readKin,
  type Link,
  type TieKind,
} from '@/features/family/kin';

const YOU = 1;
const DAD = 2;
const MUM = 3;
const SISTER = 4;
const HER_HUSBAND = 5;
const NEPHEW = 6;
const UNCLE = 7;
const GRANDPA = 8;
const NEW_HERE = 9;
const everyone = [YOU, DAD, MUM, SISTER, HER_HUSBAND, NEPHEW, UNCLE, GRANDPA, NEW_HERE];
const parent = (a: number, b: number): Link => ({ a, b, kind: 'parent' });
const links: Link[] = [
  parent(DAD, YOU),
  parent(MUM, YOU),
  parent(DAD, SISTER),
  parent(MUM, SISTER),
  parent(GRANDPA, DAD),
  parent(GRANDPA, UNCLE),
  parent(SISTER, NEPHEW),
  parent(HER_HUSBAND, NEPHEW),
  { a: SISTER, b: HER_HUSBAND, kind: 'partner' },
];
const kin = readKin(links);
const floors = floorsOf(kin, YOU, everyone);
const tiesOf = (id: number) => ({
  parents: kin.parents(id),
  children: kin.children(id),
  partners: kin.partners(id),
  siblings: kin.parents(id).length > 0 ? [] : kin.siblings(id),
});
const offered = (id: number, kind: TieKind, fit: string, ties = tiesOf(id)) =>
  everyone.filter(
    (o) =>
      o !== id && fitAs(kind, o, { kin, floors, id, floor: floors.get(id) ?? 0, ties }) === fit,
  );

describe('who is offered', () => {
  it('shows only your parents once you have two', () => {
    expect(offered(YOU, 'parents', 'likely')).toEqual([DAD, MUM]);
  });

  it('never offers your parents, sister or grandfather as a partner', () => {
    expect(offered(YOU, 'partners', 'no')).toEqual([DAD, MUM, SISTER, GRANDPA]);
    // Someone just added has no place yet, so they could be.
    expect(offered(YOU, 'partners', 'likely')).toEqual([NEW_HERE]);
  });

  it('leaves out children who have both parents', () => {
    expect(offered(YOU, 'children', 'likely')).toEqual([NEW_HERE]);
    expect(offered(YOU, 'children', 'no')).toEqual([DAD, MUM, SISTER, GRANDPA]);
    expect(offered(DAD, 'children', 'likely')).toEqual([YOU, SISTER, NEW_HERE]);
  });

  it('never offers a couple as each other’s parents or children', () => {
    expect(offered(DAD, 'parents', 'no')).toContain(MUM);
    expect(offered(DAD, 'children', 'no')).toContain(MUM);
    expect(offered(DAD, 'partners', 'likely')).toEqual([MUM, NEW_HERE]);
  });

  it('offers whoever one parent is with as the other', () => {
    const ties = { ...tiesOf(YOU), parents: [MUM] };
    expect(offered(YOU, 'parents', 'likely', ties)).toEqual([DAD, MUM, NEW_HERE]);
  });

  it('keeps an unusual choice within reach', () => {
    expect(offered(YOU, 'partners', 'maybe')).toEqual([HER_HUSBAND, NEPHEW, UNCLE]);
  });

  it('stops asking for what you have', () => {
    const genderOf = (id: number) => (id === DAD ? 'm' : null);
    expect(hasRoomFor(kin, 'father', YOU, genderOf)).toBe(false);
    expect(hasRoomFor(kin, 'wife', YOU, genderOf)).toBe(true);
    expect(hasRoomFor(kin, 'husband', SISTER, genderOf)).toBe(false);
    expect(hasRoomFor(kin, 'father', HER_HUSBAND, genderOf)).toBe(true);
    expect(hasRoomFor(kin, 'son', YOU, genderOf)).toBe(true);
    expect(floorFor(floors, 'brother', DAD)).toBe(1);
  });
});
