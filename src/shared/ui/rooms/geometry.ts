/** The room is drawn on a 390 by 236 grid and scaled to the screen. */
export const GRID = { width: 390, height: 236 };
/** The slim doors, without the status bar. */
export const SLIM_HEIGHT = 84;

/** Where a side door hangs on the grid, for the left wall. The right one mirrors it. */
export const DOOR = { x: 12, y: 66, width: 80, height: 164 };
export const DOOR_SHAPE = 'M12 229V108C12 58 92 72 92 118V179Z';
export const DOOR_PANELS = 'M22 128V110C22 78 82 88 82 120V126ZM22 212V186L82 160V178Z';
/** The floor seen through an open door. */
export const DOOR_FLOOR = 'M11 231 93 180 92 170 12 214Z';

/** The small door in the back wall, for the room straight ahead when there are four. */
export const BACK_DOOR = { x: 217, y: 91, width: 62, height: 80 };
export const BACK_DOOR_SHAPE = 'M217 171V122a31 31 0 0 1 62 0V171Z';
export const BACK_DOOR_PANEL = 'M222 148v-25a26 26 0 0 1 52 0v25Z';

export type Side = 'left' | 'right' | 'ahead';

/**
 * Which rooms the doors lead to. With two rooms, one wall has a window instead. With
 * four, the one that isn't next door is straight ahead.
 */
export function neighbours(index: number, count: number): Record<Side, number | null> {
  if (count < 2) return { left: null, right: null, ahead: null };
  if (count === 2) {
    return index === 0
      ? { left: null, right: 1, ahead: null }
      : { left: 0, right: null, ahead: null };
  }
  return {
    left: (index + count - 1) % count,
    right: (index + 1) % count,
    ahead: count === 4 ? (index + 2) % count : null,
  };
}

/** Walking through a door, in milliseconds. */
export const WALK = {
  total: 850,
  /** The door swings open. */
  swing: [0, 320],
  /** The old room rushes past. */
  leave: [224, 800],
  /** The new one comes into view. */
  enter: [350, 850],
} as const;
