import type { Diet, MealType, NeverReason, Off } from './constants';

export const mealLabels: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  snack: 'Snacks',
  dinner: 'Dinner',
};

/** For counting them: "6 lunches". */
export const mealsWord: Record<Exclude<MealType, 'snack'>, { one: string; many: string }> = {
  breakfast: { one: 'breakfast', many: 'breakfasts' },
  lunch: { one: 'lunch', many: 'lunches' },
  dinner: { one: 'dinner', many: 'dinners' },
};

export const dietLabels: Record<Diet, string> = {
  veg: 'Veg',
  egg: 'Veg and egg',
  nonveg: 'Everything',
};

export const reasonLabels: Record<NeverReason, string> = {
  later: 'New to me, will try later',
  taste: 'I don’t like the taste',
  allergy: 'I’m allergic to it',
  heavy: 'Too heavy for me',
  time: 'Takes too long to make',
  health: 'Health reasons',
};

/** Under someone's name. */
export const shortReasons: Record<NeverReason, string> = {
  later: 'Will try later',
  taste: 'Doesn’t like the taste',
  allergy: 'Allergic to it',
  heavy: 'Too heavy',
  time: 'Takes too long',
  health: 'Health reasons',
};

/** The same about someone else, who doesn't cook it. */
export const theirReasons = (them: string): { reason: NeverReason; label: string }[] => [
  { reason: 'later', label: `New to ${them}, will try later` },
  { reason: 'taste', label: 'Doesn’t like the taste' },
  { reason: 'allergy', label: 'Allergic to it' },
  { reason: 'heavy', label: `Too heavy for ${them}` },
  { reason: 'health', label: 'Health reasons' },
];

/** What is happening instead of cooking. Saying so is up to them. */
export const offLabels: Record<Exclude<Off, 'off'>, string> = {
  out: 'Eating out',
  order: 'Ordering in',
  leftovers: 'Leftovers',
  fasting: 'Fasting',
};
export const describeOff = (off: Off, past = false) => ({
  title: past ? 'Didn’t cook' : 'Not cooking',
  detail: off === 'off' ? null : offLabels[off],
});
