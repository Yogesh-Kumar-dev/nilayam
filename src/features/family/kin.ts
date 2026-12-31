import type { Relation } from './constants';

export type Link = { a: number; b: number; kind: 'parent' | 'partner' | 'sibling' };
export type Gender = 'm' | 'f' | null;

export type Kin = ReturnType<typeof readKin>;

/** Answers questions about who belongs to whom. */
export function readKin(links: readonly Link[]) {
  const unique = (ids: number[]) => [...new Set(ids)];
  const parents = (id: number) =>
    unique(links.filter((l) => l.kind === 'parent' && l.b === id).map((l) => l.a));
  const children = (id: number) =>
    unique(links.filter((l) => l.kind === 'parent' && l.a === id).map((l) => l.b));
  const both = (id: number, kind: Link['kind']) =>
    unique(
      links
        .filter((l) => l.kind === kind && (l.a === id || l.b === id))
        .map((l) => (l.a === id ? l.b : l.a)),
    );
  const partners = (id: number) => both(id, 'partner');

  function siblings(id: number): number[] {
    const found = new Set<number>();
    const waiting = [id];
    // Your brother's brother is yours too when nobody has said who the parents are.
    for (let next = waiting.pop(); next !== undefined; next = waiting.pop()) {
      for (const s of both(next, 'sibling')) {
        if (s !== id && !found.has(s)) {
          found.add(s);
          waiting.push(s);
        }
      }
    }
    parents(id).forEach((p) => children(p).forEach((c) => c !== id && found.add(c)));
    return [...found];
  }
  /** Partners, and whoever they have a child with. */
  const couple = (id: number) =>
    unique([...partners(id), ...children(id).flatMap(parents)]).filter((p) => p !== id);

  /** Everyone above or below, with how many steps away. */
  function reach(id: number, step: (id: number) => number[]): Map<number, number> {
    const found = new Map<number, number>();
    let level = [id];
    for (let n = 1; level.length > 0; n++) {
      level = unique(level.flatMap(step)).filter((x) => x !== id && !found.has(x));
      level.forEach((x) => found.set(x, n));
    }
    return found;
  }
  const ancestors = (id: number) => reach(id, parents);
  const descendants = (id: number) => reach(id, children);

  return { parents, children, partners, siblings, couple, ancestors, descendants };
}

const pick = (g: Gender, m: string, f: string, either: string) =>
  g === 'm' ? m : g === 'f' ? f : either;
const great = (n: number) => 'great-'.repeat(Math.max(0, n));

/** One word for it, or null when there isn't one. */
function wordFor(
  kin: Kin,
  from: number,
  id: number,
  genderOf: (id: number) => Gender,
): string | null {
  const g = genderOf(id);
  if (id === from) return 'you';
  if (kin.partners(from).includes(id)) return pick(g, 'husband', 'wife', 'partner');

  const up = kin.ancestors(from);
  const down = kin.descendants(from);
  const siblings = kin.siblings(from);
  const above = up.get(id);
  if (above) {
    return above === 1
      ? pick(g, 'father', 'mother', 'parent')
      : `${great(above - 2)}${pick(g, 'grandfather', 'grandmother', 'grandparent')}`;
  }
  const below = down.get(id);
  if (below) {
    return below === 1
      ? pick(g, 'son', 'daughter', 'child')
      : `${great(below - 2)}${pick(g, 'grandson', 'granddaughter', 'grandchild')}`;
  }
  if (siblings.includes(id)) return pick(g, 'brother', 'sister', 'sibling');

  for (const s of siblings) {
    const n = kin.descendants(s).get(id);
    if (n) return `${great(n - 1)}${pick(g, 'nephew', 'niece', 'sibling’s child')}`;
  }
  for (const [elder, n] of up) {
    const beside = kin.siblings(elder).filter((s) => !up.has(s));
    if (beside.includes(id) || beside.some((s) => kin.couple(s).includes(id))) {
      return `${great(n - 1)}${pick(g, 'uncle', 'aunt', n === 1 ? 'parent’s sibling' : 'elder')}`;
    }
    if (n === 1 && beside.some((s) => kin.children(s).includes(id))) return 'cousin';
  }

  // By marriage.
  if ([...up].some(([p, n]) => n === 1 && kin.partners(p).includes(id))) {
    return pick(g, 'stepfather', 'stepmother', 'step-parent');
  }
  for (const p of kin.partners(from)) {
    if (kin.parents(p).includes(id))
      return pick(g, 'father-in-law', 'mother-in-law', 'parent-in-law');
    if (kin.siblings(p).includes(id)) {
      return pick(g, 'brother-in-law', 'sister-in-law', 'sibling-in-law');
    }
    if (kin.children(p).includes(id)) return pick(g, 'stepson', 'stepdaughter', 'stepchild');
  }
  if ([...down].some(([c, n]) => n === 1 && kin.partners(c).includes(id))) {
    return pick(g, 'son-in-law', 'daughter-in-law', 'child-in-law');
  }
  if (siblings.some((s) => kin.couple(s).includes(id))) {
    return pick(g, 'brother-in-law', 'sister-in-law', 'sibling-in-law');
  }
  if (kin.children(from).some((c) => kin.parents(c).includes(id))) {
    return pick(g, 'child’s father', 'child’s mother', 'child’s other parent');
  }

  return null;
}

/**
 * What `id` is to `from`, such as "father" or "cousin’s wife". Further away than one
 * word reaches, it goes by way of someone in between, in as few steps as it can.
 */
export function relationOf(
  kin: Kin,
  from: number,
  id: number,
  genderOf: (id: number) => Gender,
): string {
  const seen = new Set([from]);
  let level: { at: number; words: string[] }[] = [{ at: from, words: [] }];
  while (level.length > 0) {
    const answers = level.flatMap(({ at, words }) => {
      const last = wordFor(kin, at, id, genderOf);
      return last ? [[...words, last].join('’s ')] : [];
    });
    if (answers.length > 0) return answers.sort((x, y) => x.length - y.length)[0];
    const next: typeof level = [];
    for (const { at, words } of level) {
      const everyone = [...kin.ancestors(at).keys(), ...kin.descendants(at).keys()];
      const reachable = new Set(
        [at, ...everyone].flatMap((n) => [
          ...kin.couple(n),
          ...kin.siblings(n),
          ...kin.parents(n),
          ...kin.children(n),
          ...kin.siblings(n).flatMap(kin.children),
        ]),
      );
      for (const n of reachable) {
        const word = seen.has(n) ? null : wordFor(kin, at, n, genderOf);
        if (!word) continue;
        seen.add(n);
        next.push({ at: n, words: [...words, word] });
      }
    }
    level = next;
  }
  return 'family';
}

/** Which floor each lives on: 0 is yours, 1 your parents', −1 your children's. */
export function floorsOf(kin: Kin, you: number, ids: readonly number[]): Map<number, number> {
  const floors = new Map([[you, 0]]);
  const waiting = [you];
  const visit = (id: number, floor: number) => {
    if (floors.has(id)) return;
    floors.set(id, floor);
    waiting.push(id);
  };
  for (let i = 0; i < waiting.length; i++) {
    const id = waiting[i];
    const floor = floors.get(id) ?? 0;
    kin.couple(id).forEach((p) => visit(p, floor));
    kin.siblings(id).forEach((s) => visit(s, floor));
    kin.parents(id).forEach((p) => visit(p, floor + 1));
    kin.children(id).forEach((c) => visit(c, floor - 1));
  }
  // Someone whose link was taken away still needs a window.
  ids.forEach((id) => visit(id, 0));
  return floors;
}

export const genderFor = (r: Relation): Gender =>
  ['son', 'husband', 'father', 'brother'].includes(r) ? 'm' : 'f';

/** The links for someone who is `relation` of `of`, before anyone changes them. */
export function usualLinks(kin: Kin, relation: Relation, of: number) {
  const siblings = kin.siblings(of);
  switch (relation) {
    case 'son':
    case 'daughter':
      return {
        parents: [of, ...kin.partners(of)].slice(0, 2),
        children: [],
        partners: [],
        siblings: [],
      };
    case 'wife':
    case 'husband':
      return {
        parents: [],
        children: kin.children(of).filter((c) => kin.parents(c).length < 2),
        partners: [of],
        siblings: [],
      };
    case 'father':
    case 'mother':
      return {
        parents: [],
        children: [of, ...siblings].filter((c) => kin.parents(c).length < 2),
        partners: [],
        siblings: [],
      };
    default: {
      const parents = kin.parents(of);
      return { parents, children: [], partners: [], siblings: parents.length > 0 ? [] : [of] };
    }
  }
}

type Tied = { parents: number[]; children: number[]; partners: number[]; siblings: number[] };
export type TieKind = 'parents' | 'children' | 'partners';
type Whose = {
  kin: Kin;
  floors: ReadonlyMap<number, number>;
  /** Who it is about, and the floor they are on. */
  id: number;
  floor: number;
  /** As chosen so far. */
  ties: Tied;
};

const FLOOR_OF: Record<Relation, number> = {
  son: -1,
  daughter: -1,
  wife: 0,
  husband: 0,
  brother: 0,
  sister: 0,
  father: 1,
  mother: 1,
};
/** The floor for someone who is `relation` of `of`. */
export const floorFor = (floors: ReadonlyMap<number, number>, relation: Relation, of: number) =>
  (floors.get(of) ?? 0) + FLOOR_OF[relation];

/**
 * How well someone fits as a parent, a child or a partner. `likely` is offered first and
 * `maybe` when asked for more, such as a second marriage. `no` can't be, such as a father
 * who is also a child. Uncles, nieces and cousins do marry in some families, so they are
 * a `maybe` or better.
 */
export function fitAs(kind: TieKind, other: number, { kin, floors, id, floor, ties }: Whose) {
  if (ties[kind].includes(other)) return 'likely';
  const { parents, children, partners } = ties;
  const taken = { parents, children, partners };
  if (Object.values(taken).some((ids) => ids.includes(other))) return 'no';

  const above = new Set(parents.flatMap((p) => [p, ...kin.ancestors(p).keys()]));
  const below = new Set(children.flatMap((c) => [c, ...kin.descendants(c).keys()]));
  const beside = [...ties.siblings, ...parents.flatMap(kin.children)].includes(other);
  if (kind !== 'parents' && above.has(other)) return 'no';
  if (kind !== 'children' && below.has(other)) return 'no';
  if (beside) return 'no';
  if (kind !== 'partners' && kin.couple(id).includes(other)) return 'no';

  // Whoever is already settled needs nobody else.
  const most = { parents: 2, children: Infinity, partners: 1 };
  if (ties[kind].length >= most[kind]) return 'maybe';
  // Nobody has said where they belong yet.
  const linked = [kin.parents, kin.children, kin.partners, kin.siblings];
  if (linked.every((of) => of(other).length === 0)) return 'likely';

  const step = { parents: 1, children: -1, partners: 0 };
  if (floors.get(other) !== floor + step[kind]) return 'maybe';
  const free = {
    // The other parent is whoever the first one is with.
    parents: () => parents.every((p) => kin.couple(p).includes(other)),
    // Not a son- or daughter-in-law.
    children: () =>
      !kin.partners(other).some((p) => children.includes(p)) &&
      kin
        .parents(other)
        .every((p) => p === id || partners.includes(p) || kin.couple(id).includes(p)),
    partners: () => kin.couple(other).every((p) => p === id),
  };
  return free[kind]() ? 'likely' : 'maybe';
}

/** Whether they could still have one. Used to leave out what is already known. */
export function hasRoomFor(
  kin: Kin,
  relation: Relation,
  of: number,
  genderOf: (id: number) => Gender,
) {
  if (relation === 'wife' || relation === 'husband') return kin.partners(of).length === 0;
  if (relation === 'father' || relation === 'mother') {
    const parents = kin.parents(of);
    return parents.length < 2 && !parents.some((p) => genderOf(p) === genderFor(relation));
  }
  return true;
}
