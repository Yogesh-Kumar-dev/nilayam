import { elephant, elephantPivots } from './elephant';
import { fluffy, fluffyPivots } from './fluffy';
import { friend, friendPivots } from './friend';
import { GREEN_AND_GOLD, neighbour, type Dress } from './neighbour';
import { squirrel, squirrelPivots } from './squirrel';
import type { CharacterParts, Pivots } from './types';

/** The names are also in `AlarmNotice.kt`, which has a small picture of each. */
export const FACES = ['neighbour', 'elephant', 'squirrel', 'friend', 'fluffy'] as const;
export type FaceName = (typeof FACES)[number];
export const faceLabels: Record<FaceName, string> = {
  neighbour: 'Neighbour',
  elephant: 'Elephant',
  squirrel: 'Squirrel',
  friend: 'Friend',
  fluffy: 'Fluffy friend',
};

export const DRESSES = ['green', 'pink', 'purple', 'blue'] as const;
export type DressName = (typeof DRESSES)[number];
export const dresses: Record<DressName, { label: string; dress: Dress }> = {
  green: { label: 'Green and gold', dress: GREEN_AND_GOLD },
  pink: {
    label: 'Pink and orange',
    dress: {
      skirt: '#D6457F',
      fold: '#B5356A',
      blouse: '#E8772E',
      blouseShade: '#C45E1C',
      voni: '#F9D27A',
      border: '#8E2A5C',
    },
  },
  purple: {
    label: 'Purple and red',
    dress: {
      skirt: '#6B4BA3',
      fold: '#573B8A',
      blouse: '#B3243F',
      blouseShade: '#8E1A31',
      voni: '#F2A24B',
      border: '#5A1530',
    },
  },
  blue: {
    label: 'Blue and yellow',
    dress: {
      skirt: '#2F6DB5',
      fold: '#24589A',
      blouse: '#E0A52E',
      blouseShade: '#C18A1B',
      voni: '#F4EFE3',
      border: '#2F6DB5',
    },
  },
};

/** Who knocks, and what she wears. Only the neighbour has a choice of dress. */
export type Who = { face: FaceName; dress: DressName };
export const USUAL_WHO: Who = { face: 'neighbour', dress: 'green' };

type Cast = { parts: CharacterParts; pivots: Pivots };
const neighbourPivots: Pivots = { sway: [76, 104], eyes: [105, 90], arm: [130, 144] };
const others: Record<Exclude<FaceName, 'neighbour'>, Cast> = {
  elephant: { parts: elephant, pivots: elephantPivots },
  squirrel: { parts: squirrel, pivots: squirrelPivots },
  friend: { parts: friend, pivots: friendPivots },
  fluffy: { parts: fluffy, pivots: fluffyPivots },
};
const dressed = new Map<DressName, Cast>();

export function castOf({ face, dress }: Who): Cast {
  if (face !== 'neighbour') return others[face];
  const known = dressed.get(dress);
  if (known) return known;
  const cast = { parts: neighbour(dresses[dress].dress), pivots: neighbourPivots };
  dressed.set(dress, cast);
  return cast;
}
