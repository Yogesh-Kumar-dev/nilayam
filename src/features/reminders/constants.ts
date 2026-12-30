export const DATE_KINDS = ['birthday', 'anniversary', 'other'] as const;
export type DateKind = (typeof DATE_KINDS)[number];

/** When to be reminded of a date, as bits, with how many days before it is. */
export const NOTICES = [
  { bit: 1, days: 0, label: 'On the day' },
  { bit: 2, days: 1, label: '1 day before' },
  { bit: 4, days: 7, label: '1 week before' },
] as const;

export const CHORE_UNITS = ['once', 'day', 'week', 'month'] as const;
export type ChoreUnit = (typeof CHORE_UNITS)[number];
export const CHORE_OUTCOMES = ['done', 'skipped'] as const;
export type ChoreOutcome = (typeof CHORE_OUTCOMES)[number];

/** `alarm` comes back if nobody answers, `once` rings a few seconds, `notify` doesn't ring. */
export const RINGS = ['alarm', 'once', 'notify'] as const;
export type Ring = (typeof RINGS)[number];
export const ringOptions: { value: Ring; label: string }[] = [
  { value: 'alarm', label: 'Alarm' },
  { value: 'once', label: 'Rings once' },
  { value: 'notify', label: 'Notification' },
];
