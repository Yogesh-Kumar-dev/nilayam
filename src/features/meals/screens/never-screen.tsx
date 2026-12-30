import { FlatList } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { Button } from '@/shared/ui/button';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';

import { MealRow } from '../components/meal-row';
import { reasonLabels } from '../labels';
import { getNevers, restoreNever } from '../preferences';

/** Everything swiped away, with a way back. */
export function NeverScreen() {
  const db = useDb();
  const insets = useSafeAreaInsets();
  const nevers = useQuery(getNevers);

  return (
    <TaskScreen room="meals" title="Never want" scroll={false}>
      <FlatList
        data={nevers}
        keyExtractor={({ card }) => `${card.kind}:${card.id}`}
        renderItem={({ item: { card, reason } }) => (
          <MealRow
            card={card}
            detail={reason ? reasonLabels[reason] : 'No reason given'}
            action={
              <Button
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
        contentContainerClassName="gap-2.5 px-4 pt-[18px]"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      />
    </TaskScreen>
  );
}
