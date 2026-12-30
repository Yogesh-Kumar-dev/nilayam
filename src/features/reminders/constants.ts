export const DATE_KINDS = ['birthday', 'anniversary', 'other'] as const;
export type DateKind = (typeof DATE_KINDS)[number];

/** When to be reminded of a date, as bits, with how many days before it is. */
export const NOTICES = [
  { bit: 1, days: 0, label: 'On the day' },
  { bit: 2, days: 1, label: '1 day before' },
  { bit: 4, days: 7, label: '1 week before' },
] as const;
