import { floorsOf, type Kin } from './kin';

/** In points. A person is a window with two short lines under it. */
export const HOUSE = {
  person: 72,
  window: { width: 56, height: 64 },
  gap: 14,
  side: 10,
  roof: 68,
  floor: 139,
  /** From a floor's ceiling to the top of a window. */
  above: 20,
} as const;

export type Room = { id: number; x: number; y: number };
export type House = {
  width: number;
  height: number;
  rooms: Room[];
  floors: number[];
  lines: string[];
};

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

/** Couples side by side, children under their parents, a floor for each generation. */
export function drawHouse(kin: Kin, you: number, ids: readonly number[], least: number): House {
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
    const widths = units[level].map((u) => u.length * HOUSE.person);
    const centres = spread(
      wish.map((w) => w.at),
      widths,
      HOUSE.gap,
    );
    units[level].forEach((unit, u) =>
      unit.forEach((id, i) => x.set(id, centres[u] + (i - (unit.length - 1) / 2) * HOUSE.person)),
    );
  };
  for (let round = 0; round < 12; round++) {
    levels.forEach((_, i) => place(i, kin.parents));
    [...levels.keys()].reverse().forEach((i) => place(i, kin.children));
  }

  const all = [...x.values()];
  const inner = Math.max(...all) - Math.min(...all) + HOUSE.person;
  const width = Math.max(least, inner + HOUSE.side * 2);
  const shift = (width - inner) / 2 - Math.min(...all) + HOUSE.person / 2;
  const ceiling = (id: number) => HOUSE.roof + levels.indexOf(floorOf.get(id) ?? 0) * HOUSE.floor;
  const centre = (id: number) => (x.get(id) ?? 0) + shift;
  const top = (id: number) => ceiling(id) + HOUSE.above;
  const middle = (id: number) => top(id) + HOUSE.window.height / 2;

  const lines: string[] = [];
  const said = new Set<string>();
  for (const id of floorOf.keys()) {
    for (const p of kin.couple(id)) {
      const key = [id, p].sort((a, b) => a - b).join();
      if (said.has(key) || floorOf.get(p) !== floorOf.get(id)) continue;
      said.add(key);
      lines.push(`M${centre(id)} ${middle(id)}H${centre(p)}`);
    }
  }

  // Each set of parents has one line down, which splits for their children.
  const sets = new Map<string, { parents: number[]; children: number[] }>();
  for (const id of floorOf.keys()) {
    const parents = kin.parents(id).filter((p) => (floorOf.get(p) ?? 0) > (floorOf.get(id) ?? 0));
    if (parents.length === 0) continue;
    const key = [...parents].sort((a, b) => a - b).join();
    const set = sets.get(key) ?? { parents, children: [] };
    set.children.push(id);
    sets.set(key, set);
  }
  const taken: { level: number; from: number; to: number; lane: number }[] = [];
  for (const { parents, children } of sets.values()) {
    const from = mean(parents.map(centre));
    const level = Math.max(...parents.map((p) => levels.indexOf(floorOf.get(p) ?? 0)));
    // Almost straight down is straight down.
    const xs = children.map((c) => (Math.abs(centre(c) - from) < 6 ? from : centre(c)));
    const [a, b] = [Math.min(from, ...xs), Math.max(from, ...xs)];
    // Lines that would run into each other take turns.
    let lane = 0;
    while (
      taken.some((t) => t.level === level && t.lane === lane && t.from <= b + 4 && t.to >= a - 4)
    )
      lane++;
    taken.push({ level, from: a, to: b, lane });
    const bus = HOUSE.roof + (level + 1) * HOUSE.floor - 10 + lane * 7;
    lines.push(`M${from} ${Math.max(...parents.map(middle))}V${bus}`);
    if (b > a) lines.push(`M${a} ${bus}H${b}`);
    children.forEach((c, i) => lines.push(`M${xs[i]} ${bus}V${top(c)}`));
  }
  // Brothers and sisters whose parents nobody has added.
  for (const id of floorOf.keys()) {
    if (kin.parents(id).length > 0) continue;
    const next = kin
      .siblings(id)
      .filter((s) => centre(s) > centre(id) && kin.parents(s).length === 0);
    if (next.length === 0 || kin.siblings(id).some((s) => centre(s) < centre(id))) continue;
    const y = top(id) - 9;
    const xs = [id, ...next].map(centre);
    lines.push(
      `M${Math.min(...xs)} ${y}H${Math.max(...xs)}`,
      ...xs.map((at) => `M${at} ${y}V${y + 9}`),
    );
  }

  return {
    width,
    height: HOUSE.roof + levels.length * HOUSE.floor,
    floors: levels,
    rooms: [...floorOf.keys()].map((id) => ({ id, x: centre(id), y: top(id) })),
    lines,
  };
}
