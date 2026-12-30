export const MEAL_TYPES = ['breakfast', 'lunch', 'snack', 'dinner'] as const;
export type MealType = (typeof MEAL_TYPES)[number];
export const isMealType = (value: string): value is MealType =>
  (MEAL_TYPES as readonly string[]).includes(value);

export const DIETS = ['veg', 'egg', 'nonveg'] as const;
export type Diet = (typeof DIETS)[number];

/**
 * What a dish usually contains when cooked the common way. A guide only: home
 * recipes vary, and compounded hing often contains wheat, which is not tagged.
 * The app must never present an untagged dish as safe.
 */
export const ALLERGENS = [
  'peanut',
  'tree_nut',
  'dairy',
  'gluten',
  'sesame',
  'soy',
  'egg',
  'fish',
  'shellfish',
] as const;
export type Allergen = (typeof ALLERGENS)[number];

/** What a health issue can ask you to avoid. */
export const AVOIDABLES = [...ALLERGENS, 'deep_fried'] as const;
export type Avoidable = (typeof AVOIDABLES)[number];

export const PREFERENCE_STATUSES = ['liked', 'never'] as const;
export type PreferenceStatus = (typeof PREFERENCE_STATUSES)[number];

export const NEVER_REASONS = ['taste', 'allergy', 'heavy', 'time', 'health'] as const;
export type NeverReason = (typeof NEVER_REASONS)[number];

/**
 * `main`: the curry the meal is built around, eaten with rice or roti.
 * `extra`: anything served alongside, such as chutney, curd or rasam.
 */
export const PAIRING_ROLES = ['main', 'extra'] as const;
export type PairingRole = (typeof PAIRING_ROLES)[number];
