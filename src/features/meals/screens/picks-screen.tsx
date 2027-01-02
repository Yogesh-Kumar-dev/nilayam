import { router } from 'expo-router';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { getDiet } from '@/shared/profile/diet';
import { Button } from '@/shared/ui/button';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';

import { describeSelection, MealRow } from '../components/meal-row';
import type { MealType } from '../constants';
import { mealLabels } from '../labels';
import { clearPreference, getDeck, getPicks } from '../preferences';
import { keptUnder } from '../tiffin';

/** What you've liked for one meal. */
export function PicksScreen({ meal }: { meal: MealType }) {
  const db = useDb();
  const insets = useSafeAreaInsets();
  const { picks, left } = useQuery((d) => ({
    picks: getPicks(d, getDiet(d))[meal],
    left: getDeck(d, meal, getDiet(d)).length,
  }));
  const openDeck = () => router.replace({ pathname: '/deck/[meal]', params: { meal } });

  return (
    <TaskScreen room="meals" title={`${mealLabels[meal]} picks`} scroll={false}>
      {left > 0 && (
        <View className="px-4 pt-[18px]">
          <Button
            main
            label={picks.length > 0 ? `Swipe the ${left} left` : `Start swiping, ${left} to see`}
            onPress={openDeck}
          />
        </View>
      )}
      <FlatList
        data={picks}
        keyExtractor={(card) => `${card.kind}:${card.id}`}
        renderItem={({ item }) => (
          <MealRow
            card={item}
            detail={describeSelection(item)}
            action={
              <Button
                label="Remove"
                accessibilityLabel={`Remove ${item.name}`}
                size="small"
                onPress={() => clearPreference(db, keptUnder(db, meal), item)}
              />
            }
          />
        )}
        ListEmptyComponent={
          <Text className="px-8 pt-16 text-center text-body text-muted">
            Nothing picked yet. What you like shows here.
          </Text>
        }
        contentContainerClassName="gap-2.5 px-4 pt-3"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      />
    </TaskScreen>
  );
}
