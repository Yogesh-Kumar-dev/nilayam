import { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Toggle } from '@/shared/ui/toggle';

import { MealRow } from '../components/meal-row';
import { MealTabs } from '../components/meal-tabs';
import { MEAL_TYPES, type MealType } from '../constants';
import { mealLabels } from '../labels';
import { keyOf } from '../preferences';
import { getEveryCard, getEverySide, getNotCooked, setCooked } from '../queries';

type Part = MealType | 'sides';
const PARTS: { value: Part; label: string }[] = [
  ...MEAL_TYPES.map((m) => ({ value: m, label: mealLabels[m] })),
  { value: 'sides', label: 'Sides' },
];

/** The master list: everything in the catalogue, and what the cook makes of it. */
export function DishesScreen() {
  const db = useDb();
  const insets = useSafeAreaInsets();
  const [part, setPart] = useState<Part>('breakfast');
  const sides = part === 'sides';
  const cards = useMemo(
    () => (part === 'sides' ? getEverySide(db) : getEveryCard(db, part)),
    [db, part],
  );
  const off = useQuery(getNotCooked);
  const cooked = cards.filter((c) => !off.has(c.id)).length;

  return (
    <TaskScreen room="meals" title="All dishes" scroll={false}>
      <MealTabs options={PARTS} value={part} onChange={setPart} />
      <FlatList
        key={part}
        data={cards}
        extraData={off}
        keyExtractor={keyOf}
        ListHeaderComponent={
          <View className="px-1 pb-1">
            <Text className="font-semibold text-title text-foreground">
              {sides ? 'At home' : 'Cooked at home'}: {cooked} of {cards.length}
            </Text>
            <Text className="text-sub text-muted">
              {sides
                ? 'Turn off what you don’t make or keep. It leaves every plate.'
                : 'Turn off what your cook doesn’t know how to make. It won’t show anywhere else.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const on = !off.has(item.id);
          return (
            <MealRow
              card={item}
              detail={item.about}
              quiet={!on}
              action={
                <Toggle
                  label={`${sides ? 'Has' : 'Cooks'} ${[item.name, item.other].filter(Boolean).join(', ')}`}
                  value={on}
                  onChange={(next) => setCooked(db, item.id, next)}
                />
              }
            />
          );
        }}
        contentContainerClassName="gap-2.5 px-4 pt-3"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      />
    </TaskScreen>
  );
}
