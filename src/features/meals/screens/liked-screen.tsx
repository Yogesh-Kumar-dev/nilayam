import { useState } from 'react';
import { SectionList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useQuery } from '@/shared/db/use-query';
import { getDiet } from '@/shared/profile/diet';
import { useRoom } from '@/shared/theme/room';
import { Choices } from '@/shared/ui/form';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';

import { CardPlate } from '../components/meal-row';
import { mealLabels, mealsWord } from '../labels';
import type { MealCard } from '../queries';
import { agreedOn, getTable, getTurn, joinNames, TABLE_MEALS, type TableMeal } from '../table';

const ACROSS = 3;
const PLATE = 72;

/** In rows, so a long list only draws what is on the screen. */
const inRows = (cards: readonly MealCard[]) =>
  Array.from({ length: Math.ceil(cards.length / ACROSS) }, (_, i) =>
    cards.slice(i * ACROSS, (i + 1) * ACROSS),
  );

/** What everyone at home likes, to look at. Nothing here can be changed. */
export function LikedScreen({ start }: { start: TableMeal }) {
  const insets = useSafeAreaInsets();
  const [meal, setMeal] = useState(start);
  const { liked, waiting } = useQuery((d) => {
    const table = getTable(d, getDiet(d));
    const each = <T,>(read: (m: TableMeal) => T) =>
      Object.fromEntries(TABLE_MEALS.map((m) => [m, read(m)])) as Record<TableMeal, T>;
    return {
      liked: each((m) =>
        [...agreedOn(table.cards[m])].sort((a, b) => a.name.localeCompare(b.name)),
      ),
      waiting: each((m) =>
        table.eaters
          .filter((e) => e.id !== null && getTurn(d, table, e, m).left.length > 0)
          .map((e) => e.name),
      ),
    };
  });
  const cards = liked[meal];
  const word = mealsWord[meal];
  const names = waiting[meal];
  const curries = cards.filter((c) => c.kind === 'curry');
  const dishes = cards.filter((c) => c.kind === 'dish');
  // Only worth a heading when there are both.
  const both = curries.length > 0 && dishes.length > 0;
  const sections = [
    { title: both ? `Curries, ${curries.length}` : '', data: inRows(curries) },
    { title: both ? `Rice dishes, ${dishes.length}` : '', data: inRows(dishes) },
  ].filter((s) => s.data.length > 0);

  return (
    <TaskScreen room="meals" title="Everyone likes" scroll={false}>
      <SectionList
        key={meal}
        sections={sections}
        stickySectionHeadersEnabled={false}
        keyExtractor={(row) => row[0].id}
        ListHeaderComponent={
          <View className="gap-3 pb-1">
            <Choices
              label="Meal"
              options={TABLE_MEALS.map((m) => ({ value: m, label: mealLabels[m] }))}
              value={meal}
              onChange={setMeal}
              wide
            />
            <View>
              <Text accessibilityRole="header" className="font-display text-name text-foreground">
                {cards.length} {cards.length === 1 ? word.one : word.many}
              </Text>
              {names.length > 0 && (
                <Text className="text-body text-muted">
                  So far. {joinNames(names)} {names.length === 1 ? 'has' : 'have'} more to see.
                </Text>
              )}
            </View>
          </View>
        }
        renderSectionHeader={({ section }) =>
          section.title ? (
            <Text
              accessibilityRole="header"
              className="pt-1 font-semibold text-body text-foreground"
            >
              {section.title}
            </Text>
          ) : null
        }
        renderItem={({ item: row }) => (
          <View className="flex-row gap-2">
            {Array.from({ length: ACROSS }, (_, i) =>
              row[i] ? <Liked key={i} card={row[i]} /> : <View key={i} className="flex-1" />,
            )}
          </View>
        )}
        ListEmptyComponent={
          <Text className="px-6 pt-10 text-center text-body text-muted">
            Nothing that everyone likes yet. It fills up as each person says what they eat.
          </Text>
        }
        contentContainerStyle={{
          gap: 8,
          paddingHorizontal: 16,
          paddingTop: 18,
          paddingBottom: insets.bottom + 24,
        }}
      />
    </TaskScreen>
  );
}

function Liked({ card }: { card: MealCard }) {
  const { tint } = useRoom();
  return (
    <View
      accessible
      accessibilityLabel={[card.name, card.other].filter(Boolean).join(', ')}
      style={{ backgroundColor: tint }}
      className="flex-1 items-center rounded-b-[14px] rounded-t-[60px] px-1 pb-2.5 pt-3"
    >
      <CardPlate card={card} size={PLATE} />
      <Text className="pt-1.5 text-center font-semibold text-sub text-foreground">{card.name}</Text>
      {card.other !== '' && <Text className="text-center text-fine text-muted">{card.other}</Text>}
    </View>
  );
}
