import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Pill } from '@/shared/ui/pill';

import { MEAL_TYPES } from '../constants';
import { mealLabels } from '../labels';
import type { Counts } from '../plan/counts';

type Props = {
  /** How many you've picked, and how many the week needs, for each meal. */
  counts: Counts;
  fillLabel: string;
  onFill: () => void;
  onCopy?: () => void;
};

function summary(picked: number, needed: number): string {
  if (needed === 0) return 'Turned off in meal times';
  if (picked === 0) return 'Nothing picked, so these stay empty';
  if (picked >= needed) return `${picked} picked, no repeats`;
  return `${picked} picked, so some repeat`;
}

/** Shown when a week has no plan yet. */
export function StartWeek({ counts, fillLabel, onFill, onCopy }: Props) {
  const hasPicks = MEAL_TYPES.some((meal) => counts[meal].picked > 0 && counts[meal].needed > 0);

  return (
    <View>
      {MEAL_TYPES.map((meal) => {
        const { picked, needed } = counts[meal];
        return (
          <View key={meal} className="flex-row items-center gap-3 border-t border-line p-4">
            <View className="flex-1">
              <Text className="text-body font-semibold text-foreground">{mealLabels[meal]}</Text>
              <Text className="text-body text-muted">{summary(picked, needed)}</Text>
            </View>
            {picked < needed && (
              <Pill
                label={picked === 0 ? 'Pick' : 'Pick more'}
                accessibilityLabel={`Pick ${mealLabels[meal].toLowerCase()} dishes`}
                size="small"
                onPress={() => router.push({ pathname: '/deck/[meal]', params: { meal } })}
              />
            )}
          </View>
        );
      })}
      <View className="gap-3 border-t border-line p-4">
        {hasPicks ? (
          <Pill label={fillLabel} filled onPress={onFill} />
        ) : (
          <Text className="text-body text-muted">
            Pick at least one dish, then come back here to fill your week.
          </Text>
        )}
        {onCopy && <Pill label="Same as last week" onPress={onCopy} />}
      </View>
    </View>
  );
}
