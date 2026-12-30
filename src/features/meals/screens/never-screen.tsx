import { FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { Pill } from '@/shared/ui/pill';
import { ScreenHeader } from '@/shared/ui/screen-header';

import { MealRow } from '../components/meal-row';
import { reasonLabels } from '../labels';
import { getNevers, restoreNever } from '../preferences';

/** Everything swiped away, with a way back. */
export function NeverScreen() {
  const db = useDb();
  const insets = useSafeAreaInsets();
  const nevers = useQuery(getNevers);

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader title="Never want" />
      <FlatList
        data={nevers}
        keyExtractor={({ card }) => `${card.kind}:${card.id}`}
        renderItem={({ item: { card, reason } }) => (
          <MealRow
            card={card}
            detail={reason ? reasonLabels[reason] : 'No reason given'}
            action={
              <Pill
                label="Bring back"
                accessibilityLabel={`Bring back ${card.name}`}
                size="small"
                onPress={() => restoreNever(db, card)}
              />
            }
          />
        )}
        ListEmptyComponent={
          <Text className="px-8 pt-16 text-center text-body text-muted">
            Nothing here. Dishes you swipe left on will show up in this list.
          </Text>
        }
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
      />
    </View>
  );
}
