import { SectionList } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { dayKey, formatDay } from '@/shared/lib/dates';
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
  const sections = [
    { title: 'To try later', data: nevers.filter((n) => n.backAt !== null) },
    { title: 'Never', data: nevers.filter((n) => n.backAt === null) },
  ].filter((s) => s.data.length > 0);

  return (
    <TaskScreen room="meals" title="Swiped away" scroll={false}>
      <SectionList
        sections={sections}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <Text accessibilityRole="header" className="pt-1 font-semibold text-body text-foreground">
            {section.title}
          </Text>
        )}
        keyExtractor={({ card }) => `${card.kind}:${card.id}`}
        renderItem={({ item: { card, reason, backAt } }) => (
          <MealRow
            card={card}
            detail={
              backAt !== null
                ? `Back on ${formatDay(dayKey(new Date(backAt)))}`
                : reason
                  ? reasonLabels[reason]
                  : 'No reason given'
            }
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
        contentContainerStyle={{
          gap: 10,
          paddingHorizontal: 16,
          paddingTop: 18,
          paddingBottom: insets.bottom + 24,
        }}
      />
    </TaskScreen>
  );
}
