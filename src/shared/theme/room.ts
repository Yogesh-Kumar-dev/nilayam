import { createContext, use } from 'react';

import { colors, rooms, type RoomColors } from './colors';

/** The colours of the room these parts are in. */
export const RoomContext = createContext<RoomColors>(rooms.hall);
export const useRoom = () => use(RoomContext);

/** On a tile, quiet buttons and choices turn white so they still stand out. */
export const TileContext = createContext(false);
export function useQuietColor(): string {
  const { tint } = useRoom();
  return use(TileContext) ? colors.background : tint;
}
