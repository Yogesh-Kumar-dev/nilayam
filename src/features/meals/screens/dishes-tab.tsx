import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useQuery } from '@/shared/db/use-query';
import { getDiet } from '@/shared/profile/diet';
import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';
import { LinkRow, Tile } from '@/shared/ui/tile';
import { Windows } from '@/shared/ui/windows';

import { Plate } from '../components/plate';
import { MEAL_TYPES, type MealType } from '../constants';
import { mealLabels } from '../labels';
import { getNevers, getPicks, PICKS_FOR_A_WEEK } from '../preferences';

const covers: Record<MealType, { dishIds: string[]; pairingIds: string[] }> = {
  breakfast: { dishIds: ['masala-dosa'], pairingIds: ['sambar', 'coconut-chutney'] },
  lunch: { dishIds: ['rice', 'roti'], pairingIds: ['dal-tadka'] },
  snack: { dishIds: ['samosa'], pairingIds: ['mint-chutney'] },
  dinner: { dishIds: ['roti'], pairingIds: ['palak-paneer'] },
};

export function DishesTab() {
  const { picks, neverCount } = useQuery((d) => ({
    picks: getPicks(d, getDiet(d)),
    neverCount: getNevers(d).length,
  }));

  return (
    <>
      {MEAL_TYPES.map((meal) => (
        <MealTile key={meal} meal={meal} count={picks[meal].length} />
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

function MealTile({ meal, count }: { meal: MealType; count: number }) {
  const { dishIds, pairingIds } = covers[meal];
  const name = mealLabels[meal].toLowerCase();
  const enough = count >= PICKS_FOR_A_WEEK;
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
          <Windows count={PICKS_FOR_A_WEEK} lit={count} />
          <Text className="text-sub text-muted">
            {enough ? `${count} picked, no repeats` : `${count} of ${PICKS_FOR_A_WEEK} picked`}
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
