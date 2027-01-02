import { router } from 'expo-router';

import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';

import { MEAL_TYPES, type MealType } from '../constants';
import { mealLabels } from '../labels';
import type { Counts } from '../plan/counts';
import { agreedOn, isTableMeal, remindersOf, type Table } from '../table';

type Props = {
  /** How many you've picked, and how many the week needs, for each meal. */
  counts: Counts;
  table: Table;
  fillLabel: string;
  onFill: () => void;
  /** Opens it empty, to choose each meal. */
  onChoose: () => void;
  onCopy?: () => void;
};

/** "6 for everyone", then who the others aren't for. */
function forEveryone(cards: Table['cards'][MealType]): string[] {
  const agreed = agreedOn(cards).length;
  const left = new Map<string, number>();
  cards.forEach((c) => c.against.forEach((who) => left.set(who, (left.get(who) ?? 0) + 1)));
  const unsure = cards.filter((c) => c.against.length === 0 && c.unsure > 0).length;
  return [
    `${agreed} for everyone`,
    ...[...left].map(([who, n]) => `${n} not for ${who === 'You' ? 'you' : who}`),
    ...(unsure > 0 ? [`${unsure} that someone hasn’t seen yet`] : []),
  ];
}

function summary(picked: number, needed: number): string {
  if (needed === 0) return 'Turned off in meal times';
  if (picked === 0) return 'Nothing picked, so these stay empty';
  if (picked >= needed) return `${picked} picked, no repeats`;
  return `${picked} picked, so some repeat`;
}

/** Shown when a week has no plan yet. */
export function StartWeek({ counts, table, fillLabel, onFill, onChoose, onCopy }: Props) {
  const hasPicks = MEAL_TYPES.some((meal) => counts[meal].picked > 0 && counts[meal].needed > 0);

  const lunchAgain = !table.allTiffin && counts.lunch.picked > 0 && counts.lunch.needed > 0;
  const together = table.eaters.length > 1;
  const reminders = table.eaters.flatMap(remindersOf);

  return (
    <>
      {MEAL_TYPES.map((meal) => {
        const { picked, needed } = counts[meal];
        if (meal === 'dinner' && needed > 0 && lunchAgain) {
          return (
            <Tile key={meal}>
              <Lines title={mealLabels[meal]} lines={['Same as lunch. Change any day you like']} />
            </Tile>
          );
        }
        return (
          <Tile key={meal}>
            <Lines
              title={mealLabels[meal]}
              lines={
                together && isTableMeal(meal) && picked > 0 && needed > 0
                  ? forEveryone(table.cards[meal])
                  : [summary(picked, needed)]
              }
            />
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
      {together && (
        <Tile className="gap-1 px-3.5 py-3">
          <Text className="font-semibold text-title text-foreground">To keep in mind</Text>
          {reminders.map((line) => (
            <Text key={line} className="text-body text-foreground">
              {line}
            </Text>
          ))}
          <Text className="text-sub text-muted">
            Dishes everyone eats go in first. It’s only a start, so swap any meal you like.
          </Text>
        </Tile>
      )}
      {hasPicks ? (
        <Button label={fillLabel} main onPress={onFill} />
      ) : (
        <Text className="px-1 text-body text-muted">
          Pick at least one dish to have the week filled for you, or choose each meal yourself.
        </Text>
      )}
      <Button label="I’ll choose myself" onPress={onChoose} />
      {onCopy && <Button label="Same as last week" onPress={onCopy} />}
    </>
  );
}
