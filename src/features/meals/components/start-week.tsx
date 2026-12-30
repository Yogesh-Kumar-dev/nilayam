import { router } from 'expo-router';

import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';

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
    <>
      {MEAL_TYPES.map((meal) => {
        const { picked, needed } = counts[meal];
        return (
          <Tile key={meal}>
            <Lines title={mealLabels[meal]} lines={[summary(picked, needed)]} />
            {picked < needed && (
              <Button
                label={picked === 0 ? 'Pick' : 'Pick more'}
                accessibilityLabel={`Pick ${mealLabels[meal].toLowerCase()} dishes`}
                size="small"
                main={picked === 0 && !hasPicks}
                onPress={() => router.push({ pathname: '/deck/[meal]', params: { meal } })}
              />
            )}
          </Tile>
        );
      })}
      {hasPicks ? (
        <Button label={fillLabel} main onPress={onFill} />
      ) : (
        <Text className="px-1 text-body text-muted">
          Pick at least one dish, then come back here to fill your week.
        </Text>
      )}
      {onCopy && <Button label="Same as last week" onPress={onCopy} />}
    </>
  );
}
