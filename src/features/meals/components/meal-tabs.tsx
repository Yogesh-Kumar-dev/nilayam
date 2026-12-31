import { ScrollView } from 'react-native';

import { Chip } from '@/shared/ui/chip';

type Props<T extends string> = {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** One row of choices that scrolls sideways. */
export function MealTabs<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="radiogroup"
      accessibilityLabel="Meal"
      className="shrink-0 grow-0"
      contentContainerClassName="gap-2 px-4 pb-1 pt-[18px]"
    >
      {options.map((o) => (
        <Chip
          key={o.value}
          label={o.label}
          on={o.value === value}
          role="radio"
          onPress={() => onChange(o.value)}
        />
      ))}
    </ScrollView>
  );
}
