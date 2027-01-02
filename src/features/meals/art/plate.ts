import { dishArt } from './dishes';
import { pairingArt } from './pairings';
import { circle, circles, scatter, type Layer } from './shapes';

/** Dishes that fill the plate or are eaten with a large bowl beside them. */
const WITH_LARGE_BOWL = new Set(['rice', 'roti', 'puri']);

type Spot = readonly [x: number, y: number, r: number];

const riceAndRoti: Layer[] = [
  [circle(68, 84, 40), '#E6C48D'],
  [scatter(10, 68, 84, 31, 3.2), '#A8743A'],
  [
    circles([
      [130, 68, 30],
      [112, 58, 17],
      [146, 84, 16],
    ]),
    '#FFFFFF',
  ],
  [scatter(24, 130, 68, 28, 2.8), '#CBD3C6'],
];

/** A place near the plate's edge. Angles go clockwise from the right. */
const near = (angle: number, away: number, r: number): Spot => {
  const turn = (angle * Math.PI) / 180;
  return [100 + away * Math.cos(turn), 100 + away * Math.sin(turn), r];
};

/** With three or more, bowls stand around the edge and leave the food in view. */
const AROUND = {
  /** The curry, then what goes along with it on either side. */
  curry: [near(45, 53, 29), ...[-3, 93, -35, 125, -66, 156].map((a) => near(a, 67, 17))],
  sides: [45, 9, 81, -27, 117, -63, 153].map((a) => near(a, 65, 18)),
  /** Rice is at the top right here, and roti on the left. */
  riceAndRoti: [
    [106, 138, 28],
    [151, 126, 17],
    [62, 146, 17],
    [170, 92, 14],
    [98, 34, 14],
    [32, 124, 14],
    [66, 37, 14],
    [131, 28, 13],
  ],
} satisfies Record<string, readonly Spot[]>;

/** More than there are places for: the same small bowls all around the edge. */
function ring(count: number): Spot[] {
  const half = Math.sin(Math.PI / count);
  const r = Math.min(17, (86 * half - 1) / (1 + half));
  return Array.from({ length: count }, (_, i) => near(45 + (360 * i) / count, 86 - r, r));
}

function bowlSpots(dishIds: readonly string[], count: number): readonly Spot[] {
  if (dishIds.length === 0) return [[100, 100, 62]];
  const large = WITH_LARGE_BOWL.has(dishIds[0]);
  if (count > 2) {
    const around: readonly Spot[] =
      dishIds.length > 1 ? AROUND.riceAndRoti : large ? AROUND.curry : AROUND.sides;
    return count > around.length ? ring(count) : around;
  }
  if (dishIds.length > 1)
    return count > 1
      ? [
          [96, 138, 31],
          [146, 124, 19],
        ]
      : [[116, 134, 34]];
  if (large)
    return [
      [128, 126, 36],
      [148, 72, 19],
    ];
  return count > 1
    ? [
        [142, 106, 25],
        [109, 147, 22],
      ]
    : [[136, 128, 29]];
}

export const dishLayers = (dishIds: readonly string[]): Layer[] =>
  dishIds.length > 1 ? [...riceAndRoti] : dishIds.flatMap((id) => dishArt[id] ?? []);

export function bowlLayers(id: string, { x, y, r }: { x: number; y: number; r: number }): Layer[] {
  const art = pairingArt[id];
  if (!art) return [];
  // Appadam lies on the plate itself, so it has a crisp edge and no bowl.
  const flat = id === 'appadam';
  return [
    [circle(x, y, r), flat ? art.bits : '#93A3A6'],
    [circle(x, y, r * (flat ? 0.94 : 0.87)), art.fill],
    [scatter(art.count, x, y, r * 0.56, r * art.size), art.bits],
  ];
}

/**
 * Builds the plate for a meal with one dish: one drawing per dish, one per pairing, with the
 * curry first. Pass no dish to draw a pairing on its own.
 */
export function plateLayers(dishIds: readonly string[], pairingIds: readonly string[]): Layer[] {
  const drawn = pairingIds.filter((id) => id in pairingArt);
  const spots = bowlSpots(dishIds, drawn.length);
  return [
    ...dishLayers(dishIds),
    ...drawn.slice(0, spots.length).flatMap((id, i) => {
      const [x, y, r] = spots[i];
      return bowlLayers(id, { x, y, r });
    }),
  ];
}
