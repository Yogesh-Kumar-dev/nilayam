import { Redirect, router } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { wordsFor } from '@/features/family/people';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { getDiet } from '@/shared/profile/diet';
import { colors } from '@/shared/theme/colors';
import { useQuietColor } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Choices } from '@/shared/ui/form';
import { Icon, type IconName } from '@/shared/ui/icon';
import { SearchField } from '@/shared/ui/search-field';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';

import { describeSelection, MealRow } from '../components/meal-row';
import { NeverSheet } from '../components/never-sheet';
import { mealLabels, shortReasons, theirReasons } from '../labels';
import { keyOf } from '../preferences';
import type { MealCard } from '../queries';
import { searchDishes } from '../search';
import {
  changeAnswer,
  getTable,
  getTurn,
  setAnswerReason,
  type Answer,
  type TableMeal,
} from '../table';

type Props = { meal: TableMeal; person: number };
type Part = 'eats' | 'not' | 'open';

const partOf = (answer: Answer | undefined): Part =>
  answer ? (answer.eats ? 'eats' : 'not') : 'open';

/** What someone else at home said about each dish, to change any of it. */
export function ChoicesScreen({ meal, person }: Props) {
  const db = useDb();
  const insets = useSafeAreaInsets();
  const { eater, cards } = useQuery((d) => {
    const table = getTable(d, getDiet(d));
    const found = table.eaters.find((e) => e.id === person);
    const all = found ? getTurn(d, table, found, meal).all : [];
    return { eater: found, cards: all.sort((a, b) => a.name.localeCompare(b.name)) };
  });
  const answers = eater?.answers;
  const partIn = (c: MealCard) => partOf(answers?.get(keyOf(c)));
  const keysIn = (part: Part) => new Set(cards.filter((c) => partIn(c) === part).map(keyOf));

  const [part, setPart] = useState<Part>(() => (keysIn('eats').size > 0 ? 'eats' : 'open'));
  // Read when the list opens, so a dish stays put after its answer changes.
  const [shown, setShown] = useState(() => keysIn(part));
  const [query, setQuery] = useState('');
  const [asking, setAsking] = useState<MealCard | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  // As it was on opening, so a wrong tap can be put right with nothing lost.
  const [before] = useState(answers);
  const list = useRef<FlatList<MealCard>>(null);
  if (!eater) return <Redirect href="/meals" />;

  const { them } = wordsFor(eater.person?.gender ?? null);
  const searching = query.trim() !== '';
  const data = searching
    ? searchDishes(
        cards.map((card) => ({ card, side: false, where: [] })),
        query,
      ).map((l) => l.card)
    : cards.filter((c) => shown.has(keyOf(c)));
  const labels: Record<Part, string> = { eats: 'Likes', not: `Not for ${them}`, open: 'Not asked' };
  const count = (p: Part) => cards.filter((c) => partIn(c) === p).length;

  const left = count('open');

  const show = (next: Part) => {
    setPart(next);
    setShown(keysIn(next));
  };
  const search = (next: string) => {
    // Back from a search, the list is as it is now.
    if (next.trim() === '') setShown(keysIn(part));
    setQuery(next);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  };
  const answer = (card: MealCard, eats: boolean) => {
    if (partIn(card) !== (eats ? 'eats' : 'not')) {
      changeAnswer(db, person, card, eats, before?.get(keyOf(card)));
    }
    if (eats) return;
    setAsking(card);
    setSheetOpen(true);
  };
  const detailOf = (card: MealCard) => {
    const said = answers?.get(keyOf(card));
    if (!said) return card.about;
    if (!said.eats) return said.reason ? shortReasons[said.reason] : card.about;
    return said.sides.size > 0 ? describeSelection(card) : card.about;
  };

  return (
    <TaskScreen
      room="meals"
      title={`${mealLabels[meal]} for ${eater.name}`}
      scroll={false}
    >
      <View className="gap-2.5 px-4 pt-[18px]">
        <Button
          main={left > 0}
          label={
            left === 0
              ? 'Swipe through them again'
              : left === cards.length
                ? `Start swiping, ${left} to see`
                : `Swipe the ${left} left`
          }
          onPress={() =>
            router.replace({ pathname: '/turn/[meal]', params: { meal, person: String(person) } })
          }
        />
        <SearchField label="Search dishes" value={query} onChange={search} />
        {!searching && (
          <Choices
            label="Show"
            options={(['eats', 'not', 'open'] as const).map((value) => ({
              value,
              label: `${labels[value]} ${count(value)}`,
            }))}
            value={part}
            onChange={show}
            wide
            compact
          />
        )}
      </View>
      <FlatList
        ref={list}
        key={searching ? 'search' : part}
        data={data}
        extraData={answers}
        keyExtractor={keyOf}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          data.length > 0 && meal !== 'breakfast' && !eater.tiffinAtNight ? (
            <Text className="px-1 text-sub text-muted">
              An answer counts for lunch and dinner alike.
            </Text>
          ) : undefined
        }
        renderItem={({ item }) => {
          const said = partIn(item);
          return (
            <MealRow
              card={item}
              detail={detailOf(item)}
              action={
                <View className="flex-row gap-1.5">
                  <AnswerButton
                    icon="close"
                    label={`${item.name}, not for ${them}`}
                    on={said === 'not'}
                    onPress={() => answer(item, false)}
                  />
                  <AnswerButton
                    icon="heart"
                    label={`${item.name}, ${eater.name} likes it`}
                    on={said === 'eats'}
                    onPress={() => answer(item, true)}
                  />
                </View>
              }
            />
          );
        }}
        ListEmptyComponent={
          <Text className="px-8 pt-10 text-center text-body text-muted">
            {searching
              ? 'No dish found. Try fewer letters, or its other name.'
              : part === 'eats'
                ? `Nothing ${eater.name} likes yet.`
                : part === 'not'
                  ? `${eater.name} hasn’t said no to anything.`
                  : 'Every dish has an answer.'}
          </Text>
        }
        contentContainerClassName="gap-2.5 px-4 pt-3"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      />
      <NeverSheet
        open={sheetOpen}
        name={asking?.name ?? ''}
        text="Skip it if you like. It’s only a note for whoever cooks."
        reasons={theirReasons(them)}
        onReason={(reason) => {
          if (asking) setAnswerReason(db, person, asking, reason);
          setSheetOpen(false);
        }}
        onClose={() => setSheetOpen(false)}
      />
    </TaskScreen>
  );
}

type AnswerProps = { icon: IconName; label: string; on: boolean; onPress: () => void };

function AnswerButton({ icon, label, on, onPress }: AnswerProps) {
  const quiet = useQuietColor();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={{ backgroundColor: on ? colors.foreground : quiet }}
      className="h-11 w-11 items-center justify-center rounded-[13px] active:opacity-70"
    >
      <Icon name={icon} size={20} color={on ? colors.background : colors.foreground} />
    </Pressable>
  );
}
