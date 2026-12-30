import { ScrollView } from 'react-native';

import { Chip } from '@/shared/ui/chip';

import { MEAL_TYPES, type MealType } from '../constants';
import { mealLabels } from '../labels';

type Props = { value: MealType; onChange: (value: MealType) => void };

export function MealTabs({ value, onChange }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="radiogroup"
      accessibilityLabel="Meal"
      className="shrink-0 grow-0"
      contentContainerClassName="gap-2 px-4 pb-1 pt-[18px]"
    >
      {MEAL_TYPES.map((meal) => (
        <Chip
          key={meal}
          label={mealLabels[meal]}
          on={meal === value}
          role="radio"
          onPress={() => onChange(meal)}
        />
      ))}
    </ScrollView>
  );
}
