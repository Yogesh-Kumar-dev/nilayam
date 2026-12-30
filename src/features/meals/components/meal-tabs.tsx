import { Pressable, ScrollView, Text } from 'react-native';

import { MEAL_TYPES, type MealType } from '../constants';

export const mealLabels: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  snack: 'Snacks',
  dinner: 'Dinner',
};

type Props = { value: MealType; onChange: (value: MealType) => void };

export function MealTabs({ value, onChange }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      className="shrink-0 grow-0"
      contentContainerClassName="gap-2 px-4 pb-3"
    >
      {MEAL_TYPES.map((meal) => {
        const selected = meal === value;
        return (
          <Pressable
            key={meal}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            hitSlop={4}
            onPress={() => onChange(meal)}
            className={`h-10 justify-center rounded-full border px-4 active:opacity-80 ${
              selected ? 'border-foreground bg-foreground' : 'border-outline'
            }`}
          >
            <Text
              className={`text-body font-semibold ${selected ? 'text-background' : 'text-foreground'}`}
            >
              {mealLabels[meal]}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
