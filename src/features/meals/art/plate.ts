import { dishArt } from './dishes';
import { pairingArt } from './pairings';
import { circle, circles, scatter, type Layer } from './shapes';

/** Dishes that fill the plate or are eaten with a large bowl beside them. */
const WITH_LARGE_BOWL = new Set(['rice', 'roti', 'puri']);
const MAX_PAIRINGS = 2;

type Spot = readonly [x: number, y: number, r: number];

const riceAndRoti: Layer[] = [
  [circle(68, 84, 40), '#E6C48D'],
  [scatter(10, 68, 84, 31, 3.2), '#A8743A'],
  [circles([[130, 68, 30], [112, 58, 17], [146, 84, 16]]), '#FFFFFF'],
  [scatter(24, 130, 68, 28, 2.8), '#CBD3C6'],
];

function bowlSpots(dishIds: readonly string[], pairingCount: number): readonly Spot[] {
  if (dishIds.length === 0) return [[100, 100, 62]];
  if (dishIds.length > 1) return pairingCount > 1 ? [[96, 138, 31], [146, 124, 19]] : [[116, 134, 34]];
  if (WITH_LARGE_BOWL.has(dishIds[0])) return [[128, 126, 36], [148, 72, 19]];
  return pairingCount > 1 ? [[142, 106, 25], [109, 147, 22]] : [[136, 128, 29]];
}

/**
 * Builds the plate for any meal: one drawing per dish, one per pairing. Pass no
 * dish to draw a pairing on its own. Only the first two pairings are drawn.
 */
export function plateLayers(dishIds: readonly string[], pairingIds: readonly string[]): Layer[] {
  const layers: Layer[] =
    dishIds.length > 1 ? [...riceAndRoti] : dishIds.flatMap((id) => dishArt[id] ?? []);

  const drawn = pairingIds.filter((id) => id in pairingArt).slice(0, MAX_PAIRINGS);
  const spots = bowlSpots(dishIds, drawn.length);

  drawn.slice(0, spots.length).forEach((id, i) => {
    const [x, y, r] = spots[i];
    const art = pairingArt[id];
    layers.push(
      [circle(x, y, r), '#93A3A6'],
      [circle(x, y, r * 0.87), art.fill],
      [scatter(art.count, x, y, r * 0.56, r * art.size), art.bits],
    );
  });

  return layers;
}
