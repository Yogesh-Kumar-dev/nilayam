export const MONEY_KINDS = [
  'groceries',
  'eating',
  'travel',
  'health',
  'bills',
  'home',
  'shopping',
  'other',
] as const;
export type MoneyKind = (typeof MONEY_KINDS)[number];
export const REGULAR_UNITS = ['day', 'week', 'month'] as const;
/** The last day a month can start on, since every month has a 28th. */
export const LAST_START = 28;
