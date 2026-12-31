import type { Deity } from './deity-types';
import { ganesha } from './ganesha';
import { hanuman } from './hanuman';
import { krishna } from './krishna';

/** The names are also in `AlarmNotice.kt`, which has a small picture of each. */
export const DEITIES = ['ganesha', 'krishna', 'hanuman'] as const;
export type DeityName = (typeof DEITIES)[number];
export const USUAL_DEITY: DeityName = 'ganesha';

export const deityLabels: Record<DeityName, string> = {
  ganesha: 'Ganesha',
  krishna: 'Krishna',
  hanuman: 'Hanuman',
};
export const deities: Record<DeityName, Deity> = { ganesha, krishna, hanuman };
