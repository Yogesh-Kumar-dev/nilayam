import { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { ScreenHeader } from '@/shared/ui/screen-header';

import { MealRow } from '../components/meal-row';
import { MealTabs } from '../components/meal-tabs';
import type { MealType } from '../constants';
import { getMealCards } from '../queries';

/** Everything in the catalogue, by meal. */
export function DishesScreen() {
  const db = useDb();
  const insets = useSafeAreaInsets();
  const [meal, setMeal] = useState<MealType>('breakfast');
  const cards = useMemo(() => getMealCards(db, meal), [db, meal]);

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader title="All dishes" />
      <MealTabs value={meal} onChange={setMeal} />
      <FlatList
        key={meal}
        data={cards}
        keyExtractor={(card) => `${card.kind}:${card.id}`}
        renderItem={({ item }) => <MealRow card={item} />}
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
      />
    </View>
  );
}
