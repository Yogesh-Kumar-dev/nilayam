import type { Avoidable, Diet, MealType, NeverReason } from './constants';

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

export const avoidableLabels: Record<Avoidable, string> = {
  peanut: 'Peanuts',
  tree_nut: 'Tree nuts',
  dairy: 'Dairy',
  gluten: 'Wheat and gluten',
  sesame: 'Sesame',
  soy: 'Soy',
  egg: 'Egg',
  fish: 'Fish',
  shellfish: 'Prawns and shellfish',
  deep_fried: 'Deep-fried food',
};

/** "Usually has peanuts, dairy", or "Usually deep fried". Null when there's nothing to say. */
export function warningText(foods: readonly Avoidable[]): string | null {
  const contents = foods.filter((f) => f !== 'deep_fried').map((f) => avoidableLabels[f].toLowerCase());
  const parts = [
    ...(contents.length > 0 ? [`has ${contents.join(', ')}`] : []),
    ...(foods.includes('deep_fried') ? ['is deep fried'] : []),
  ];
  return parts.length > 0 ? `Usually ${parts.join(' and ')}` : null;
}
