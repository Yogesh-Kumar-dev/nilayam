/** Drawings sit on a 200 by 200 plate. A layer is an SVG path and its fill. */
export type Layer = readonly [path: string, fill: string];
type Spot = readonly [x: number, y: number, r: number];

const n = (v: number) => Number(v.toFixed(1));

export const circle = (x: number, y: number, r: number) =>
  `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`;

export const circles = (spots: readonly Spot[]) => spots.map((s) => circle(...s)).join('');

/** The box around a drawing. Reads the circles above, and paths with absolute points. */
export function boundsOf(layers: readonly Layer[]) {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const [path] of layers) {
    const rest = path.replace(/M([\d.-]+) ([\d.-]+)a([\d.]+) [^Z]*Z/g, (_, x, y, r) => {
      xs.push(Number(x), Number(x) + 2 * Number(r));
      ys.push(Number(y) - Number(r), Number(y) + Number(r));
      return '';
    });
    for (const [, command, text] of rest.matchAll(/([A-Z])([^A-Z]*)/gi)) {
      const points = (text.match(/-?[\d.]+/g) ?? []).map(Number);
      // An arc's own numbers come before where it ends.
      const from = command === 'A' ? points.slice(-2) : points;
      from.forEach((v, i) => (i % 2 === 0 ? xs : ys).push(v));
    }
  }
  if (xs.length === 0) return { left: 0, top: 0, right: 200, bottom: 200 };
  return {
    left: Math.min(...xs),
    top: Math.min(...ys),
    right: Math.max(...xs),
    bottom: Math.max(...ys),
  };
}

/** Evenly spread dots in a circle, in the pattern of a sunflower head. */
export const scatter = (count: number, x: number, y: number, spread: number, r: number) =>
  Array.from({ length: count }, (_, i) => {
    const angle = i * 2.4;
    const distance = spread * Math.sqrt((i + 0.5) / count);
    return circle(x + distance * Math.cos(angle), y + distance * Math.sin(angle), r);
  }).join('');

const LEAF = '#2F7D3B';
export const leaves = (count = 7): Layer => [scatter(count, 88, 88, 34, 3.6), LEAF];

/** Round flat things: roti, paratha, dosa. */
export const disc = (edge: string, face: string, spots: string, dots = 13): Layer[] => [
  [circle(83, 87, 53), edge],
  [circle(83, 87, 49), face],
  [scatter(dots, 83, 87, 40, 3.6), spots],
];

/** A mound of rice, upma or poha. */
export const heap = (fill: string, grain: string): Layer[] => [
  [circles([[84, 90, 50], [66, 114, 24], [108, 70, 24]]), fill],
  [scatter(44, 86, 92, 48, 3.4), grain],
];

/** Several round pieces, each with a shaded edge. */
export const pieces = (spots: readonly Spot[], edge: string, face: string): Layer[] => [
  [circles(spots.map(([x, y, r]) => [x, y + 3, r + 1])), edge],
  [circles(spots), face],
];

export const THREE: readonly Spot[] = [[62, 73, 25], [113, 57, 25], [62, 126, 25]];
export const SIX: readonly Spot[] = [
  [60, 70, 18], [98, 52, 18], [52, 110, 18], [92, 92, 18], [132, 74, 18], [80, 134, 18],
];

/** A folded or rolled dosa. */
export const roll = (edge: string, face: string, shine: string): Layer[] => [
  ['M30 108L138 34Q156 30 160 50L58 138Q30 140 30 108Z', edge],
  ['M36 108L138 40Q150 38 153 50L58 130Q38 132 36 108Z', face],
  ['M50 108L132 52L136 56L56 114Z', shine],
];

/** Food served in its own bowl. */
export const bowl = (fill: string, bits: string, count: number, size: number): Layer[] => [
  [circle(100, 100, 62), '#AEBCBE'],
  [circle(100, 100, 57), fill],
  [scatter(count, 100, 100, 50, size), bits],
];
