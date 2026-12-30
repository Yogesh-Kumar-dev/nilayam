/** SVG for each part, all on the same 240 by 260 grid so they line up. */
export type CharacterParts = Record<
  | 'braid'
  | 'back'
  | 'body'
  | 'left'
  | 'right'
  | 'head'
  | 'eyes'
  | 'smile'
  | 'laugh'
  | 'knock'
  | 'cheer'
  | 'tray'
  | 'glass'
  | 'hits',
  string
>;

export type Pose = 'knock' | 'wait' | 'cheer';
export type Item = 'tray' | 'glass';
export const CHARACTER_GRID = { width: 240, height: 260 };
