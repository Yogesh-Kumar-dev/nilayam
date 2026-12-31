/** What a piece is, so it can move by itself. `body` stays with the whole figure. */
export type DeityPart =
  'halo' | 'body' | 'earL' | 'earR' | 'bless' | 'item' | 'trunk' | 'tail' | 'eyes';
export type DeityPivots = { [P in Exclude<DeityPart, 'body'>]?: readonly [number, number] };

/** `gift` is their own: modaks, a flute, or hands together. */
export type Deity = {
  poses: Record<'gift' | 'glass' | 'tray', readonly (readonly [DeityPart, string])[]>;
  /** Drawn in place of the eyes. */
  shut: string;
  pivots: DeityPivots;
};
/** What they bring. */
export type Item = 'glass' | 'tray';
export const DEITY_GRID = { x: -4, y: -22, width: 248, height: 278 };

/**
 * How they answer. They bless when a medicine is taken, and are only ever calm about
 * one that wasn't: never sad, angry or let down.
 */
export type Moment = 'idle' | 'flap' | 'play' | 'dance' | 'feast' | 'bless' | 'nod' | 'rest';

/** A different one for each glass, so it doesn't get old. `glasses` counts the one just drunk. */
export const glassMoment = (glasses: number, goal: number): Moment =>
  glasses === goal ? 'feast' : (['flap', 'play', 'dance'] as const)[Math.max(0, glasses - 1) % 3];

/** How long each lasts, in milliseconds. */
export const MOMENT_MS: Record<Moment, number> = {
  idle: 0,
  flap: 2600,
  play: 2800,
  dance: 3000,
  feast: 4400,
  bless: 4800,
  nod: 2200,
  rest: 2600,
};
