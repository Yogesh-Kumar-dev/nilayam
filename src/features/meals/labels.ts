import type { Diet, MealType, NeverReason } from './constants';

export const mealLabels: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  snack: 'Snacks',
  dinner: 'Dinner',
};

export const dietLabels: Record<Diet, string> = {
  veg: 'Veg',
  egg: 'Veg and egg',
  nonveg: 'Everything',
};

export const reasonLabels: Record<NeverReason, string> = {
  taste: 'I don’t like the taste',
  allergy: 'I’m allergic to it',
  heavy: 'Too heavy for me',
  time: 'Takes too long to make',
  health: 'Health reasons',
};
