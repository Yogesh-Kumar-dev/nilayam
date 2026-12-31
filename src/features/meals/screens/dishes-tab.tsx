import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useQuery } from '@/shared/db/use-query';
import { getDiet } from '@/shared/profile/diet';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';
import { Lines, LinkRow, Tile } from '@/shared/ui/tile';
import { Windows } from '@/shared/ui/windows';

import { Plate } from '../components/plate';
import { MEAL_TYPES, type MealType } from '../constants';
import { mealLabels } from '../labels';
import { getNevers, getPicks, PICKS_FOR_A_WEEK } from '../preferences';
import { getTable, getTurn, goalFor, joinNames, TABLE_MEALS } from '../table';

const covers: Record<MealType, { dishIds: string[]; pairingIds: string[] }> = {
  breakfast: { dishIds: ['masala-dosa'], pairingIds: ['sambar', 'coconut-chutney'] },
  lunch: { dishIds: ['rice', 'roti'], pairingIds: ['dal-tadka'] },
  snack: { dishIds: ['samosa'], pairingIds: ['mint-chutney'] },
  dinner: { dishIds: ['roti'], pairingIds: ['palak-paneer'] },
};

export function DishesTab() {
  const { picks, neverCount, people, waiting } = useQuery((d) => {
    const table = getTable(d, getDiet(d));
    return {
      picks: getPicks(d, getDiet(d)),
      neverCount: getNevers(d).length,
      people: table.eaters.length,
      waiting: table.eaters
        .filter(
          (e) => e.id !== null && TABLE_MEALS.some((m) => getTurn(d, table, e, m).left.length > 0),
        )
        .map((e) => e.name),
    };
  });

  return (
    <>
      <Tile
        accessibilityLabel="Who eats at home"
        onPress={() => router.push('/table')}
        className="flex-row items-center gap-3 px-3.5 py-3"
      >
        <Icon name="friends" />
        <Lines
          title="Who eats at home"
          lines={[
            people < 2
              ? 'Add who lives with you, and plan for everyone'
              : waiting.length > 0
                ? `${joinNames(waiting)} ${waiting.length === 1 ? 'has' : 'have'} dishes left to see`
                : `${people} of you, and everyone has answered`,
          ]}
        />
        <Icon name="forward" size={18} />
      </Tile>
      {MEAL_TYPES.map((meal) => (
        <MealTile key={meal} meal={meal} count={picks[meal].length} goal={goalFor(people, meal)} />
      ))}
      <LinkRow
        label="Dishes you swiped away"
        detail={String(neverCount)}
        onPress={() => router.push('/never')}
      />
      <LinkRow label="Browse all dishes" onPress={() => router.push('/dishes')} />
    </>
  );
}

type TileProps = { meal: MealType; count: number; goal: number };

function MealTile({ meal, count, goal }: TileProps) {
  const { dishIds, pairingIds } = covers[meal];
  const name = mealLabels[meal].toLowerCase();
  const enough = count >= goal;
  return (
    <Tile>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${mealLabels[meal]}, ${count} picked. See your picks`}
        disabled={count === 0}
        onPress={() => router.push({ pathname: '/picks/[meal]', params: { meal } })}
        className="flex-1 flex-row items-center gap-3 active:opacity-60"
      >
        <Plate dishIds={dishIds} pairingIds={pairingIds} size={60} />
        <View className="flex-1 gap-1">
          <Text className="font-semibold text-title text-foreground">{mealLabels[meal]}</Text>
          <Windows
            count={goal}
            lit={count}
            {...(goal > PICKS_FOR_A_WEEK && { width: 7, height: 13, gap: 2 })}
          />
          <Text className="text-sub text-muted">
            {!enough
              ? `${count} of ${goal} picked`
              : goal > PICKS_FOR_A_WEEK
                ? `${count} picked`
                : `${count} picked, no repeats`}
          </Text>
        </View>
      </Pressable>
      <Button
        label={count === 0 ? 'Start' : enough ? 'Add more' : 'Continue'}
        accessibilityLabel={`Choose ${name} dishes`}
        size="small"
        main={count === 0}
        onPress={() => router.push({ pathname: '/deck/[meal]', params: { meal } })}
      />
    </Tile>
  );
}
