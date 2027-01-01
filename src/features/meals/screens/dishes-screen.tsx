import { useMemo, useRef, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { Empty } from '@/shared/ui/empty';
import { SearchField } from '@/shared/ui/search-field';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Toggle } from '@/shared/ui/toggle';

import { MealRow } from '../components/meal-row';
import { MealTabs } from '../components/meal-tabs';
import { MEAL_TYPES, type MealType } from '../constants';
import { mealLabels } from '../labels';
import { keyOf } from '../preferences';
import { getEveryCard, getEverySide, getNotCooked, setCooked } from '../queries';
import { getCatalogue, searchDishes, type Listed } from '../search';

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
  const [query, setQuery] = useState('');
  const list = useRef<FlatList<Listed>>(null);
  const searching = query.trim() !== '';
  const sides = part === 'sides';
  const inPart = useMemo<Listed[]>(
    () =>
      (part === 'sides' ? getEverySide(db) : getEveryCard(db, part)).map((card) => ({
        card,
        side: part === 'sides',
        where: [],
      })),
    [db, part],
  );
  const catalogue = useMemo(() => (searching ? getCatalogue(db) : []), [db, searching]);
  const found = useMemo(() => searchDishes(catalogue, query), [catalogue, query]);
  const off = useQuery(getNotCooked);
  const cooked = inPart.filter(({ card }) => !off.has(card.id)).length;

  const search = (next: string) => {
    setQuery(next);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  };

  return (
    <TaskScreen room="meals" title="All dishes" scroll={false}>
      <SearchField
        label="Search all dishes"
        value={query}
        onChange={search}
        className="mx-4 mt-[18px]"
      />
      {/* A search looks in every meal, so there is none to choose. */}
      {!searching && <MealTabs options={PARTS} value={part} onChange={setPart} />}
      <FlatList
        ref={list}
        key={searching ? 'search' : part}
        data={searching ? found : inPart}
        extraData={off}
        keyExtractor={({ card }) => keyOf(card)}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          searching ? (
            found.length > 0 ? (
              <Text
                accessibilityLiveRegion="polite"
                className="px-1 pb-1 font-semibold text-title text-foreground"
              >
                {found.length} found
              </Text>
            ) : undefined
          ) : (
            <View className="px-1 pb-1">
              <Text className="font-semibold text-title text-foreground">
                {sides ? 'At home' : 'Cooked at home'}: {cooked} of {inPart.length}
              </Text>
              <Text className="text-sub text-muted">
                {sides
                  ? 'Turn off what you don’t make or keep. It leaves every plate.'
                  : 'Turn off what your cook doesn’t know how to make. It won’t show anywhere else.'}
              </Text>
            </View>
          )
        }
        ListEmptyComponent={
          <Empty title="No dish found" text="Try fewer letters, or its other name." />
        }
        renderItem={({ item: { card, side, where } }) => {
          const on = !off.has(card.id);
          return (
            <MealRow
              card={card}
              detail={card.about}
              where={where.join(', ')}
              quiet={!on}
              action={
                <Toggle
                  label={`${side ? 'Has' : 'Cooks'} ${[card.name, card.other].filter(Boolean).join(', ')}`}
                  value={on}
                  onChange={(next) => setCooked(db, card.id, next)}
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
