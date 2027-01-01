import type { Cooked } from '../plan/fill';
import { dishArt } from './dishes';
import { bowlLayers, dishLayers } from './plate';
import { boundsOf, circle, type Layer } from './shapes';

/** A drawing moved and sized to its place. */
export type Part = { layers: readonly Layer[]; x: number; y: number; scale: number };
type Ring = { x: number; y: number; r: number };

const INSIDE = 89;
const GAP = 1.5;
const LARGEST = 31;
/** Sides are smaller than dishes. */
const SIDE = 0.6;

/** How much of the ring a bowl against the plate's edge takes. */
const turnOf = (r: number) => 2 * Math.asin((r + GAP) / (INSIDE - r));

/**
 * Bowls around the edge of a plate, dishes first and then sides. They get smaller until
 * there is room for all, so nothing is ever left off.
 */
export function ringFor(dishes: number, sides: number): Ring[] {
  const radii = (r: number) => [
    ...Array.from({ length: dishes }, () => r),
    ...Array.from({ length: sides }, () => r * SIDE),
  ];
  let r = LARGEST;
  const taken = () => radii(r).reduce((sum, x) => sum + turnOf(x), 0);
  while (taken() > 2 * Math.PI && r > 4) r -= 0.5;
  const space = (2 * Math.PI - taken()) / (dishes + sides);
  // The first one stands at the bottom right.
  let angle = Math.PI / 4 - turnOf(r) / 2 - space / 2;
  return radii(r).map((x) => {
    const turn = turnOf(x) + space;
    const at = angle + turn / 2;
    angle += turn;
    return { x: 100 + (INSIDE - x) * Math.cos(at), y: 100 + (INSIDE - x) * Math.sin(at), r: x };
  });
}

/** Fits a drawing into a circle, whatever part of the plate it was drawn on. */
function fitted(layers: readonly Layer[], { x, y, r }: Ring): Part {
  const box = boundsOf(layers);
  const scale = (2 * r) / Math.max(box.right - box.left, box.bottom - box.top);
  return {
    layers,
    scale,
    x: x - ((box.left + box.right) / 2) * scale,
    y: y - ((box.top + box.bottom) / 2) * scale,
  };
}

const asDrawn = (layers: readonly Layer[]): Part => ({ layers, x: 0, y: 0, scale: 1 });

/**
 * A meal with several dishes: the rice, roti or first dish in the middle, and everything
 * else around it. A curry is in a bowl and any other dish on a small plate of its own.
 */
export function thaliParts(
  middle: readonly string[],
  dishes: readonly Cooked[],
  sides: readonly string[],
): Part[] {
  const ring = ringFor(dishes.length, sides.length);
  const largest = ring[0]?.r ?? LARGEST;
  // The bowls stand a little over what is in the middle.
  const centre = { x: 100, y: 100, r: INSIDE - 2 * largest + 9 };
  return [
    fitted(dishLayers(middle), centre),
    ...dishes.flatMap(({ kind, id }, i) => {
      const at = ring[i];
      if (kind === 'curry') return [asDrawn(bowlLayers(id, at))];
      return [
        asDrawn([
          [circle(at.x, at.y, at.r), '#AEBCBE'],
          [circle(at.x, at.y, at.r * 0.93), '#F1F5F5'],
        ]),
        fitted(dishArt[id] ?? [], { ...at, r: at.r * 0.74 }),
      ];
    }),
    ...sides.map((id, i) => asDrawn(bowlLayers(id, ring[dishes.length + i]))),
  ];
}
