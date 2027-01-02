import { floorsOf, type Kin } from './kin';

/** In points. A person is a window, with their name on the front edge of the floor below it. */
export const HOUSE = {
  /** The least room a person gets. Longer names get more. */
  person: 74,
  window: { width: 50, height: 58 },
  gap: 6,
  side: 6,
  depth: 84,
  roof: 104,
  /** From a floor to its ceiling. */
  tall: 76,
  name: { size: 13, line: 17, telugu: 19 },
  bracket: { size: 12, line: 15, telugu: 19 },
} as const;
/** Empty space on the ground floor this wide is a room of its own. */
const EMPTY = 62;

export type Named = { id: number; name: string; bracket: string | null };
/** `x` is from the middle of the house. */
export type Room = { floor: number; from: number; to: number; ids: number[] };
export type Floor = { top: number; base: number; end: number };
export type House = {
  width: number;
  /** From the top of the roof to the ground. */
  height: number;
  /** The generations, oldest first. */
  generations: number[];
  floors: Floor[];
  rooms: Room[];
  people: { id: number; x: number; floor: number; width: number }[];
  door: number | null;
};

const TELUGU = /[\u0C00-\u0C7F]/;
/** A little more than it needs, because the real width is only known once it is drawn. */
const lengthOf = (text: string, size: number) =>
  [...text].reduce(
    (sum, c) =>
      sum +
      (TELUGU.test(c)
        ? 0.62
        : /[mwMW]/.test(c)
          ? 0.88
          : /[A-Z]/.test(c)
            ? 0.68
            : /[iljtfr .’'-]/.test(c)
              ? 0.34
              : 0.56),
    0,
  ) * size;

/** How many lines it takes when it only breaks between words. */
export function countLines(text: string, size: number, width: number): number {
  let lines = 1;
  let used = 0;
  for (const word of text.split(/\s+/)) {
    const needs = lengthOf(word, size);
    const space = used > 0 ? size * 0.3 : 0;
    if (used > 0 && used + space + needs > width) {
      lines++;
      used = needs;
    } else used += space + needs;
  }
  return lines;
}

type Size = { size: number; line: number; telugu: number };
const longest = (text: string, { size }: Size, scale: number) =>
  Math.max(...text.split(/\s+/).map((word) => lengthOf(word, size * scale)));
const tallness = (text: string, { size, line, telugu }: Size, width: number, scale: number) =>
  countLines(text, size * scale, width) * (TELUGU.test(text) ? telugu : line) * scale;

/** Whose rooms light up with someone: their parents and children. */
export const closest = (kin: Kin, id: number) => ({
  parents: kin.parents(id),
  children: kin.children(id),
});

const mean = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length;

/** The places closest to the wished ones that keep their order and don't overlap. */
export function spread(
  wished: readonly number[],
  widths: readonly number[],
  gap: number,
): number[] {
  let at = 0;
  const offsets = widths.map((w, i) => {
    if (i > 0) at += widths[i - 1] / 2 + gap + w / 2;
    return at;
  });
  const blocks: { sum: number; count: number }[] = [];
  wished.forEach((w, i) => {
    blocks.push({ sum: w - offsets[i], count: 1 });
    // Two that would overlap move apart evenly, as one block.
    while (blocks.length > 1) {
      const [a, b] = blocks.slice(-2);
      if (a.sum / a.count <= b.sum / b.count) break;
      blocks.splice(-2, 2, { sum: a.sum + b.sum, count: a.count + b.count });
    }
  });
  return blocks
    .flatMap((b) => Array<number>(b.count).fill(b.sum / b.count))
    .map((x, i) => x + offsets[i]);
}

/**
 * Couples side by side, children under their parents, a floor for each generation.
 * No name is ever cut: a person is as wide as their longest word, and a floor's front
 * edge as tall as its longest name. `scale` is how much larger the phone's text is.
 */
export function drawHouse(
  kin: Kin,
  you: number,
  named: readonly Named[],
  least: number,
  scale = 1,
): House {
  const ids = named.map((p) => p.id);
  const widths = new Map(
    named.map(({ id, name, bracket }) => [
      id,
      Math.ceil(
        Math.max(
          HOUSE.person,
          longest(name, HOUSE.name, scale) + 4,
          bracket ? longest(bracket, HOUSE.bracket, scale) + 4 : 0,
        ),
      ),
    ]),
  );
  const widthOf = (id: number) => widths.get(id) ?? HOUSE.person;
  const across = (unit: readonly number[]) => unit.reduce((sum, id) => sum + widthOf(id), 0);
  const floorOf = floorsOf(kin, you, ids);
  const levels = [...new Set(floorOf.values())].sort((a, b) => b - a);
  const on = (floor: number) => [...floorOf].filter(([, f]) => f === floor).map(([id]) => id);

  // Your side of the family starts on the left, your partner's on the right.
  const x = new Map<number, number>();
  const partners = kin.partners(you);
  const wander = (from: number, avoid: number[], side: number) => {
    const seen = new Set([from, ...avoid]);
    const waiting = [from];
    for (let i = 0; i < waiting.length; i++) {
      const id = waiting[i];
      if (!x.has(id)) x.set(id, side * (i + 1) * HOUSE.person);
      [...kin.siblings(id), ...kin.parents(id), ...kin.couple(id), ...kin.children(id)].forEach(
        (n) => {
          if (!seen.has(n)) {
            seen.add(n);
            waiting.push(n);
          }
        },
      );
    }
  };
  const ours = kin.children(you);
  wander(you, [...partners, ...ours], -1);
  partners.forEach((p) => wander(p, [you, ...ours], 1));
  [...floorOf.keys()].forEach((id, i) => !x.has(id) && x.set(id, i));

  const units = levels.map((floor) => {
    const left = on(floor);
    const found: number[][] = [];
    while (left.length > 0) {
      const unit = [left.shift() ?? 0];
      for (let i = 0; i < unit.length; i++) {
        kin.couple(unit[i]).forEach((p) => {
          const at = left.indexOf(p);
          if (at >= 0) unit.push(...left.splice(at, 1));
        });
      }
      found.push(unit);
    }
    return found;
  });

  const place = (level: number, towards: (id: number) => number[]) => {
    const near = (id: number) => towards(id).flatMap((n) => x.get(n) ?? []);
    const wish = units[level].map((unit) => {
      const all = unit.flatMap(near);
      return { unit, at: all.length > 0 ? mean(all) : mean(unit.map((id) => x.get(id) ?? 0)) };
    });
    wish.sort((a, b) => a.at - b.at);
    units[level] = wish.map((w) => w.unit);
    units[level].forEach((unit) => {
      const own = (id: number) => {
        const elders = kin.parents(id).flatMap((p) => x.get(p) ?? []);
        return elders.length > 0 ? mean(elders) : (x.get(id) ?? 0);
      };
      unit.sort((a, b) => own(a) - own(b));
      // Whoever has two partners stands between them.
      const shared = unit.find((id) => kin.couple(id).length > 1);
      if (unit.length === 3 && shared !== undefined) {
        unit.splice(unit.indexOf(shared), 1);
        unit.splice(1, 0, shared);
      }
    });
    const centres = spread(
      wish.map((w) => w.at),
      units[level].map(across),
      HOUSE.gap,
    );
    units[level].forEach((unit, u) => {
      let left = centres[u] - across(unit) / 2;
      unit.forEach((id) => {
        x.set(id, left + widthOf(id) / 2);
        left += widthOf(id);
      });
    });
  };
  for (let round = 0; round < 12; round++) {
    levels.forEach((_, i) => place(i, kin.parents));
    [...levels.keys()].reverse().forEach((i) => place(i, kin.children));
  }

  // Floors that drift apart are pulled back, so the house is no wider than its fullest one.
  const ends = units.flat(2).flatMap((id) => {
    const at = x.get(id) ?? 0;
    return [at - widthOf(id) / 2, at + widthOf(id) / 2];
  });
  const full = (found: number[][]) => across(found.flat()) + HOUSE.gap * (found.length - 1);
  const fits = Math.max(least - HOUSE.side * 2, ...units.map(full));
  const left = (Math.min(...ends) + Math.max(...ends) - fits) / 2;
  units.forEach((found) => {
    const move = (unit: number[], by: number) =>
      unit.forEach((id) => x.set(id, (x.get(id) ?? 0) + by));
    let from = left;
    found.forEach((unit) => {
      const start = (x.get(unit[0]) ?? 0) - widthOf(unit[0]) / 2;
      move(unit, Math.max(0, from - start));
      from = Math.max(from, start) + across(unit) + HOUSE.gap;
    });
    let to = left + fits;
    [...found].reverse().forEach((unit) => {
      const end = (x.get(unit[0]) ?? 0) - widthOf(unit[0]) / 2 + across(unit);
      move(unit, Math.min(0, to - end));
      to = Math.min(to, end) - across(unit) - HOUSE.gap;
    });
  });

  const edges = [...floorOf.keys()].flatMap((id) => {
    const at = x.get(id) ?? 0;
    return [at - widthOf(id) / 2, at + widthOf(id) / 2];
  });
  const [first, last] = [Math.min(...edges), Math.max(...edges)];
  const width = Math.max(least, last - first + HOUSE.side * 2);
  const centre = (id: number) => (x.get(id) ?? 0) - (first + last) / 2;

  let top: number = HOUSE.roof;
  const floors = levels.map((level) => {
    const words = named
      .filter((p) => floorOf.get(p.id) === level)
      .map(
        ({ id, name, bracket }) =>
          tallness(name, HOUSE.name, widthOf(id), scale) +
          (bracket ? tallness(bracket, HOUSE.bracket, widthOf(id), scale) : 0),
      );
    const floor = { top, base: top + HOUSE.tall, end: top + HOUSE.tall + Math.max(...words) + 10 };
    top = floor.end;
    return floor;
  });

  const half = width / 2;
  const rooms = units.flatMap((found, floor): Room[] => {
    const own = found.map((unit) => ({
      ids: unit,
      from: centre(unit[0]) - widthOf(unit[0]) / 2,
      to: centre(unit[unit.length - 1]) + widthOf(unit[unit.length - 1]) / 2,
    }));
    const ground = floor === levels.length - 1;
    const empty: Room[] = [];
    // Walls go halfway between two rooms, and on the ground floor round what is empty.
    const wall = (left: number, right: number, sides: 'left' | 'right' | 'both') => {
      const spare = sides === 'both' ? HOUSE.gap : HOUSE.gap / 2;
      if (ground && right - left - spare >= EMPTY) {
        const from = sides === 'right' ? left : left + HOUSE.gap / 2;
        const to = sides === 'left' ? right : right - HOUSE.gap / 2;
        empty.push({ floor, from, to, ids: [] });
        return [from, to];
      }
      const middle = sides === 'right' ? left : sides === 'left' ? right : (left + right) / 2;
      return [middle, middle];
    };
    const walls = [
      wall(-half, own[0].from, 'right'),
      ...own.slice(1).map((next, i) => wall(own[i].to, next.from, 'both')),
      wall(own[own.length - 1].to, half, 'left'),
    ];
    return [
      ...own.map(({ ids: who }, i) => ({
        floor,
        from: walls[i][1],
        to: walls[i + 1][0],
        ids: who,
      })),
      ...empty,
    ].sort((a, b) => a.from - b.from);
  });
  const hall = rooms
    .filter((r) => r.ids.length === 0)
    .sort((a, b) => b.to - b.from - (a.to - a.from) || b.from - a.from)[0];

  return {
    width,
    height: top,
    generations: levels,
    floors,
    rooms,
    people: [...floorOf.keys()].map((id) => ({
      id,
      x: centre(id),
      floor: levels.indexOf(floorOf.get(id) ?? 0),
      width: widthOf(id),
    })),
    door: hall ? (hall.from + hall.to) / 2 : null,
  };
}
