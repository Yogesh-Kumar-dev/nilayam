import { HOUSE, type House } from './house';

/** How far the house turns to each side, in radians. Further, and names would touch. */
export const MOST = (20 * Math.PI) / 180;
/** Things further back sit a little higher, as if seen from slightly above. */
const TILT = 0.1;

export type Point = readonly [x: number, y: number, z: number];
/** Where you stand. `middle` is the middle of the screen, `level` the height of your eyes. */
export type Stand = { middle: number; level: number; distance: number; end: number };

/** You stand further from a wide house, so its far side isn't tiny. */
export const standFor = (house: House, view: number): Stand => ({
  middle: view / 2,
  level: house.height / 2,
  distance: Math.max(1500, house.width * 3),
  end: house.width / 2 + 14,
});

/** A point of the house on the screen, and how large things are there. `z` is 0 at the front. */
export function project(
  { middle, level, distance }: Stand,
  turn: number,
  shift: number,
  [x, y, z]: Point,
): [number, number, number] {
  'worklet';
  const deep = z + HOUSE.depth / 2;
  const across = x * Math.cos(turn) + deep * Math.sin(turn);
  const near = deep * Math.cos(turn) - x * Math.sin(turn);
  const size = distance / (distance - near);
  return [middle + shift + across * size, level + (y - level + near * TILT) * size, size];
}

/**
 * `look` goes from -1, the right end, to 1, the left end. The house turns with it, and
 * one wider than the screen also slides, so that end comes into view.
 */
export function standAt(stand: Stand, look: number): { turn: number; shift: number } {
  'worklet';
  const turn = look * MOST;
  const side = look < 0 ? 1 : -1;
  const [edge] = project(stand, turn, 0, [side * stand.end, stand.level, 0]);
  const over = Math.max(0, side * (edge - stand.middle) - stand.middle + 4);
  return { turn, shift: -side * Math.abs(look) * over };
}

/** How much further down the near corner comes when the house is turned all the way. */
export function dropOf(house: House, view: number): number {
  const stand = standFor(house, view);
  const at = (turn: number) =>
    project(stand, turn, 0, [-house.width / 2, house.height, 0])[1] - house.height;
  return Math.ceil(Math.max(at(MOST), at(0)));
}

/** `side` is the one that has to be in sight for it to be drawn. */
export type Face = { points: Point[]; fill: string; side?: -1 | 1 };
export type Paint = {
  room: (room: number) => string;
  ceiling: string;
  floor: string;
  wall: string;
  front: string;
  outside: string;
  roof: string;
  slope: string;
  door: string;
};

/** Every flat piece of the house, the furthest first. */
export function facesOf(house: House, paint: Paint): Face[] {
  const { floors, rooms, door } = house;
  const half = house.width / 2;
  const back = -HOUSE.depth;
  const faces: Face[] = [];
  const upright = (x: number, from: number, to: number): Point[] => [
    [x, from, 0],
    [x, from, back],
    [x, to, back],
    [x, to, 0],
  ];
  const flat = (y: number): Point[] => [
    [-half, y, 0],
    [half, y, 0],
    [half, y, back],
    [-half, y, back],
  ];
  const facing = (from: number, to: number, top: number, end: number, z: number): Point[] => [
    [from, top, z],
    [to, top, z],
    [to, end, z],
    [from, end, z],
  ];

  rooms.forEach(({ floor, from, to }, i) => {
    const { top, base } = floors[floor];
    faces.push({ fill: paint.room(i), points: facing(from, to, top, base, back) });
  });
  if (door !== null) {
    const { base } = floors[floors.length - 1];
    faces.push({ fill: paint.door, points: facing(door - 20, door + 20, base - 62, base, back) });
  }
  floors.forEach(({ top, base }) => {
    faces.push(
      { fill: paint.ceiling, points: flat(top) },
      { fill: paint.floor, points: flat(base) },
    );
  });
  floors.forEach(({ top, base }, floor) => {
    const walls = new Set(
      rooms.filter((r) => r.floor === floor).flatMap((r) => [Math.round(r.from), Math.round(r.to)]),
    );
    walls.forEach((x) => faces.push({ fill: paint.wall, points: upright(x, top, base) }));
  });
  floors.forEach(({ base, end }) =>
    faces.push({ fill: paint.front, points: facing(-half, half, base, end, 0) }),
  );

  const eave = half + 12;
  const peak = 8;
  for (const side of [-1, 1] as const) {
    faces.push({
      fill: paint.outside,
      side,
      points: upright(side * half, HOUSE.roof, house.height),
    });
    faces.push({
      fill: paint.slope,
      side,
      points: [
        [side * eave, HOUSE.roof, 10],
        [side * eave, HOUSE.roof, back - 10],
        [0, peak, back - 10],
        [0, peak, 10],
      ],
    });
  }
  faces.push({
    fill: paint.roof,
    points: [
      [-eave, HOUSE.roof, 10],
      [eave, HOUSE.roof, 10],
      [0, peak, 10],
    ],
  });
  return faces;
}

/** A piece as a path on the screen. */
export function pathOf(stand: Stand, turn: number, shift: number, { points, side }: Face): string {
  'worklet';
  // Turned right you see the left side, and the other way round.
  if (side !== undefined && side * turn > -0.01) return 'M0 0';
  const at = points.map((p) => {
    const [x, y] = project(stand, turn, shift, p);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return `M${at.join('L')}Z`;
}
