export const MIN_MINUTES = 5;
export const MAX_MINUTES = 720;
export const STEP_MINUTES = 5;
export const USUAL_MINUTES = [15, 30, 45, 60, 90, 120];

export const LOGIN_KINDS = ['website', 'app', 'bank'] as const;
export type LoginKind = (typeof LOGIN_KINDS)[number];
