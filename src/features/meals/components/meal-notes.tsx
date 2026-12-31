import { View } from 'react-native';

import { Text } from '@/shared/ui/text';

import type { Notes } from '../table';

/** Who a meal is for, and what to remember while cooking it. */
export function MealNotes({ notes: { eats, others, allergies } }: { notes: Notes }) {
  if (!eats && others.length === 0 && allergies.length === 0) return null;
  return (
    <View className="px-1 pb-0.5">
      {eats && <Text className="text-sub text-foreground">{eats}</Text>}
      {others.map((line) => (
        <Text key={line} className="text-sub text-foreground">
          {line}
        </Text>
      ))}
      {allergies.map((line) => (
        <Text key={line} className="font-semibold text-sub text-alert">
          {line}
        </Text>
      ))}
    </View>
  );
}
