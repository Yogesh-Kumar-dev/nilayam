import { Redirect } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { wordsFor } from '@/features/family/people';
import { useDb } from '@/shared/db/provider';
import { getDiet } from '@/shared/profile/diet';
import { Button } from '@/shared/ui/button';
import { goBack } from '@/shared/ui/screen-header';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';

import { DeckButton } from '../components/deck-button';
import { DeckCard } from '../components/deck-card';
import { EaterFace } from '../components/eater-face';
import { NeverSheet } from '../components/never-sheet';
import { SwipeCard, type SwipeCardHandle, type SwipeDirection } from '../components/swipe-card';
import { useChoosing } from '../components/use-choosing';
import { NEVER_REASONS } from '../constants';
import { mealLabels, mealsWord, reasonLabels, theirReasons } from '../labels';
import type { MealCard } from '../queries';
import {
  getTable,
  getTurn,
  lastAlongOf,
  saveAnswer,
  setAnswerReason,
  type Eater,
  type TableMeal,
  type Turn,
} from '../table';

type Props = { meal: TableMeal; person: number };

/** Someone else at home says which dishes they eat. */
export function TurnScreen({ meal, person }: Props) {
  const db = useDb();
  // Read once, so the cards stay put while they are answered.
  const [{ eater, turn }] = useState(() => {
    const table = getTable(db, getDiet(db));
    const found = table.eaters.find((e) => e.id === person);
    return { eater: found, turn: found && getTurn(db, table, found, meal) };
  });
  const [who, setWho] = useState<'they' | 'you' | null>(null);
  if (!eater || !turn) return <Redirect href="/meals" />;
  const { them } = wordsFor(eater.person?.gender ?? null);

  if (who) {
    return <Cards eater={eater} person={person} turn={turn} meal={meal} own={who === 'they'} />;
  }
  return (
    <TaskScreen
      room="meals"
      title={mealLabels[meal]}
      scroll={false}
      bare
      footer={
        <>
          <Button label={`I’m ${eater.name}`} main onPress={() => setWho('they')} />
          <Button label={`I’ll answer for ${them}`} onPress={() => setWho('you')} />
        </>
      }
    >
      <View className="flex-1 items-center justify-center gap-6 px-7 pb-10">
        <EaterFace eater={eater} size={150} />
        <View className="gap-2.5">
          <Text
            accessibilityRole="header"
            className="text-center font-display text-display text-foreground"
          >
            Hand the phone to {eater.name}
          </Text>
          <Text className="text-center text-title text-foreground">
            {turn.left.length === 0
              ? 'Every dish has an answer. Go through them again to change any.'
              : `${turn.left.length} ${mealsWord[meal].many} to see, starting with the ones the family likes. Stop at any time and carry on later.`}
          </Text>
        </View>
      </View>
    </TaskScreen>
  );
}

/** How long it takes to make is for the cook to say. */
const ownReasons = NEVER_REASONS.filter((r) => r !== 'time').map((reason) => ({
  reason,
  label: reasonLabels[reason],
}));

type CardsProps = Props & { eater: Eater; turn: Turn; own: boolean };

function Cards({ eater, person, turn, meal, own }: CardsProps) {
  const db = useDb();
  const again = turn.left.length === 0;
  const deck = again ? turn.all : turn.left;
  const before = turn.all.length - deck.length;
  const { mealOf, choosingFor } = useChoosing(() => lastAlongOf(eater));
  const [asking, setAsking] = useState<MealCard | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [undone, setUndone] = useState<{ index: number; from: SwipeDirection } | null>(null);
  const [last, setLast] = useState<SwipeDirection[]>([]);
  const front = useRef<SwipeCardHandle>(null);
  const card = deck[index];
  const { they, them } = wordsFor(eater.person?.gender ?? null);
  const no = own ? 'Not for me' : `Not for ${them}`;
  const yes = own ? 'I’ll eat it' : `${they[0].toUpperCase()}${they.slice(1)}’ll eat it`;

  const answer = (c: MealCard, direction: SwipeDirection) => {
    const { dishIds, extraIds } = mealOf(c);
    const eats = direction === 'right';
    saveAnswer(db, person, c, eats, {
      sides: c.kind === 'curry' ? [...dishIds, ...extraIds] : extraIds,
    });
    if (!eats) {
      setAsking(c);
      setSheetOpen(true);
    }
    setUndone(null);
    setLast((all) => [...all, direction]);
    setIndex((i) => i + 1);
  };
  const undo = () => {
    const from = last.at(-1);
    const previous = deck[index - 1];
    if (!from || !previous) return;
    // On a second look, what was said before comes back.
    const earlier = eater.answers.get(`${previous.kind}:${previous.id}`);
    saveAnswer(db, person, previous, earlier?.eats ?? null, {
      sides: [...(earlier?.sides ?? [])],
      reason: earlier?.reason,
    });
    setUndone({ index: index - 1, from });
    setLast((all) => all.slice(0, -1));
    setIndex((i) => i - 1);
  };

  return (
    <TaskScreen
      room="meals"
      title={`${mealLabels[meal]} for ${eater.name}`}
      action={{ label: 'Undo', onPress: undo, disabled: index === 0 }}
      wall={
        card && (
          <View className="flex-row items-center justify-center gap-3 pb-3 pt-0.5">
            <EaterFace eater={eater} size={28} />
            <Text
              accessibilityLiveRegion="polite"
              className="font-semibold text-body text-foreground"
            >
              {before + index + 1} of {turn.all.length}
            </Text>
          </View>
        )
      }
      bare={card !== undefined}
      scroll={false}
      footer={
        card && (
          <>
            <View className="flex-row gap-2">
              <DeckButton label={no} icon="close" onPress={() => front.current?.swipe('left')} />
              <DeckButton
                label={yes}
                icon="heart"
                main
                onPress={() => front.current?.swipe('right')}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={goBack}
              className="min-h-11 items-center justify-center active:opacity-60"
            >
              <Text className="font-semibold text-body text-foreground">That’s enough for now</Text>
            </Pressable>
          </>
        )
      }
    >
      {card ? (
        <View className="mx-4 flex-1">
          {deck
            .slice(index, index + 2)
            .map((c, i) => (
              <SwipeCard
                key={`${c.kind}:${c.id}`}
                ref={i === 0 ? front : undefined}
                active={i === 0}
                enterFrom={undone?.index === index && i === 0 ? undone.from : undefined}
                labels={{ left: no, right: yes }}
                onSwiped={(direction) => answer(c, direction)}
              >
                <DeckCard card={c} choosing={choosingFor(c, null)} />
              </SwipeCard>
            ))
            .reverse()}
        </View>
      ) : (
        <View className="flex-1 justify-center gap-2 px-6 pb-16">
          <Text className="text-center font-display text-name text-foreground">
            {own ? `Thank you, ${eater.name}` : 'That’s all of them'}
          </Text>
          <Text className="mb-3 text-center text-body text-muted">
            {own
              ? 'You can hand the phone back now.'
              : `You can change what ${they} ${they === 'they' ? 'eat' : 'eats'} from any meal in the week.`}
          </Text>
          <Button main label="Done" onPress={goBack} />
        </View>
      )}

      <NeverSheet
        open={sheetOpen}
        name={asking?.name ?? ''}
        text="Skip it if you like. It’s only a note for whoever cooks."
        reasons={own ? ownReasons : theirReasons(them)}
        onReason={(reason) => {
          if (asking) setAnswerReason(db, person, asking, reason);
          setSheetOpen(false);
        }}
        onClose={() => setSheetOpen(false)}
      />
    </TaskScreen>
  );
}
