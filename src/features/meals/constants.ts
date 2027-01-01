export const MEAL_TYPES = ['breakfast', 'lunch', 'snack', 'dinner'] as const;
export type MealType = (typeof MEAL_TYPES)[number];
export const isMealType = (value: string): value is MealType =>
  (MEAL_TYPES as readonly string[]).includes(value);

export const DIETS = ['veg', 'egg', 'nonveg'] as const;
export type Diet = (typeof DIETS)[number];

/** What a card is about: a dish, or a curry eaten with rice or roti. */
export const CARD_KINDS = ['dish', 'curry'] as const;
export type CardKind = (typeof CARD_KINDS)[number];

export const PREFERENCE_STATUSES = ['liked', 'never'] as const;
export type PreferenceStatus = (typeof PREFERENCE_STATUSES)[number];

export const NEVER_REASONS = ['later', 'taste', 'allergy', 'heavy', 'time', 'health'] as const;
export type NeverReason = (typeof NEVER_REASONS)[number];
export const CHAARU = 'rasam';
/** What can go along with a curry on its card. The base decides which of them fit. */
export const ALONG: readonly string[] = [CHAARU, 'curd', 'avakaya', 'vadiyalu', 'appadam'];
/** Runny enough to have on rice without chaaru, so it isn't suggested with these. */
export const LIKE_CHAARU: ReadonlySet<string> = new Set([
  'sambar',
  'majjiga-pulusu',
  'kadhi-pakora',
  'sorakaya-pulusu',
  'kodiguddu-pulusu',
  'chepala-pulusu',
  'bendakaya-pulusu',
  'mukkala-pulusu',
  'pachi-pulusu',
  'chamagadda-pulusu',
  'thotakura-pulusu',
  'ullipaya-pulusu',
  'bellam-pulusu',
  'ulava-chaaru',
  'pappu-chaaru',
  'natu-kodi-pulusu',
  'pulasa-pulusu',
]);

/** Eaten under a curry. Never what a meal is called. */
export const BASES = ['rice', 'roti'] as const;
export const isBase = (id: string) => (BASES as readonly string[]).includes(id);
/** How many dishes one meal can have, besides rice, roti and sides. A feast has a few. */
export const MAX_DISHES = 6;

/** A meal nobody is cooking, and what is happening instead if they said. */
export const OFFS = ['off', 'out', 'order', 'leftovers', 'fasting'] as const;
export type Off = (typeof OFFS)[number];

/** How long a dish kept for later stays away before it returns to the deck. */
export const LATER_DAYS = 28;

/**
 * `main`: the curry the meal is built around, eaten with rice or roti.
 * `extra`: anything served alongside, such as chutney, curd or rasam.
 */
export const PAIRING_ROLES = ['main', 'extra'] as const;
export type PairingRole = (typeof PAIRING_ROLES)[number];
