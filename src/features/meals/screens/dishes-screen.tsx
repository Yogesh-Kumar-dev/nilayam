import { useMemo, useState } from 'react';
import { FlatList } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { TaskScreen } from '@/shared/ui/task-screen';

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
    <TaskScreen room="meals" title="All dishes" scroll={false}>
      <MealTabs value={meal} onChange={setMeal} />
      <FlatList
        key={meal}
        data={cards}
        keyExtractor={(card) => `${card.kind}:${card.id}`}
        renderItem={({ item }) => <MealRow card={item} />}
        contentContainerClassName="gap-2.5 px-4 pt-3"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      />
    </TaskScreen>
  );
}
