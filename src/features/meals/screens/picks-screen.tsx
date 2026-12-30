import { router } from 'expo-router';
import { FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { getDiet } from '@/shared/profile/diet';
import { Pill } from '@/shared/ui/pill';
import { ScreenHeader } from '@/shared/ui/screen-header';

import { describeSelection, MealRow } from '../components/meal-row';
import type { MealType } from '../constants';
import { mealLabels } from '../labels';
import { clearPreference, getPicks } from '../preferences';

/** What you've liked for one meal. */
export function PicksScreen({ meal }: { meal: MealType }) {
  const db = useDb();
  const insets = useSafeAreaInsets();
  const picks = useQuery((d) => getPicks(d, getDiet(d))[meal]);
  const openDeck = () => router.replace({ pathname: '/deck/[meal]', params: { meal } });

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader
        title={`${mealLabels[meal]} picks`}
        action={{ label: 'Add', onPress: openDeck }}
      />
      <FlatList
        data={picks}
        keyExtractor={(card) => `${card.kind}:${card.id}`}
        renderItem={({ item }) => (
          <MealRow
            card={item}
            detail={describeSelection(item)}
            action={
              <Pill
                label="Remove"
                accessibilityLabel={`Remove ${item.name}`}
                size="small"
                onPress={() => clearPreference(db, meal, item)}
              />
            }
          />
        )}
        ListEmptyComponent={
          <Text className="px-8 pt-16 text-center text-body text-muted">
            Nothing picked yet. Tap Add to start choosing.
          </Text>
        }
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
      />
    </View>
  );
}
