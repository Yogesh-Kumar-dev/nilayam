import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { getDiet } from '@/shared/profile/diet';
import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Icon, type IconName } from '@/shared/ui/icon';
import { goBack } from '@/shared/ui/screen-header';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Windows } from '@/shared/ui/windows';

import { DeckCard } from '../components/deck-card';
import { NeverSheet } from '../components/never-sheet';
import { SwipeCard, type SwipeCardHandle, type SwipeDirection } from '../components/swipe-card';
import type { MealType } from '../constants';
import { mealLabels, warningText } from '../labels';
import { mealFromOptions } from '../plan/fill';
import {
  clearPreference,
  getDeck,
  getPicks,
  PICKS_FOR_A_WEEK,
  saveLike,
  saveNever,
  setNeverReason,
} from '../preferences';
import type { MealCard } from '../queries';
import { getSuitability } from '../suitability';

type Action = 'liked' | 'never' | 'skipped';

const defaultsOf = (card: MealCard) => card.options.filter((o) => o.isDefault).map((o) => o.id);

export function DeckScreen({ meal }: { meal: MealType }) {
  const db = useDb();

  // The deck is read once. Skipped cards come back the next time it opens.
  const [deck] = useState(() => getDeck(db, meal, getDiet(db)));
  const [suitability] = useState(() => getSuitability(db, getDiet(db)));
  const [history, setHistory] = useState<Action[]>([]);
  const [liked, setLiked] = useState(() => getPicks(db, getDiet(db))[meal].length);
  const [choices, setChoices] = useState<Record<string, string[]>>({});
  const [undone, setUndone] = useState<{ index: number; from: SwipeDirection } | null>(null);
  const [asking, setAsking] = useState<MealCard | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const front = useRef<SwipeCardHandle>(null);

  const index = history.length;
  const card = deck[index];
  const selectedFor = (c: MealCard) => choices[c.id] ?? defaultsOf(c);

  const record = (action: Action) => {
    setUndone(null);
    setHistory((h) => [...h, action]);
  };

  const onSwiped = (swiped: MealCard, direction: SwipeDirection) => {
    if (direction === 'right') {
      saveLike(db, meal, swiped, selectedFor(swiped));
      setLiked((n) => n + 1);
      record('liked');
    } else {
      saveNever(db, meal, swiped);
      setAsking(swiped);
      setSheetOpen(true);
      record('never');
    }
  };

  const undo = () => {
    const last = history.at(-1);
    if (!last) return;
    const previous = deck[index - 1];
    if (last !== 'skipped') clearPreference(db, meal, previous);
    if (last === 'liked') setLiked((n) => n - 1);
    setUndone({ index: index - 1, from: last === 'liked' ? 'right' : 'left' });
    setHistory((h) => h.slice(0, -1));
  };

  const progress = (
    <View className="flex-row items-center justify-center gap-3 pb-3 pt-0.5">
      <Windows
        count={PICKS_FOR_A_WEEK}
        lit={liked}
        width={22}
        height={30}
        gap={5}
        light={colors.background}
        dim={colors.dim}
      />
      <Text accessibilityLiveRegion="polite" className="font-semibold text-body text-foreground">
        {liked > PICKS_FOR_A_WEEK ? `${liked} picked` : `${liked} of ${PICKS_FOR_A_WEEK}`}
      </Text>
    </View>
  );

  return (
    <TaskScreen
      room="meals"
      title={mealLabels[meal]}
      action={{ label: 'Undo', onPress: undo, disabled: index === 0 }}
      wall={progress}
      bare={card !== undefined}
      scroll={false}
      footer={
        card && (
          <View className="flex-row gap-2">
            <DeckButton label="Never" icon="close" onPress={() => front.current?.swipe('left')} />
            <DeckButton label="Not now" icon="forward" onPress={() => record('skipped')} />
            <DeckButton label="Like" icon="heart" main onPress={() => front.current?.swipe('right')} />
          </View>
        )
      }
    >
      {card ? (
        <View className="mx-4 flex-1">
          {/* The next card waits behind, so nothing pops in when one leaves. */}
          {deck
            .slice(index, index + 2)
            .map((c, i) => (
              <SwipeCard
                key={`${c.kind}:${c.id}`}
                ref={i === 0 ? front : undefined}
                active={i === 0}
                enterFrom={undone?.index === index && i === 0 ? undone.from : undefined}
                onSwiped={(direction) => onSwiped(c, direction)}
              >
                <DeckCard
                  card={c}
                  selected={selectedFor(c)}
                  warning={warningText(suitability.warnings(mealFromOptions(c, selectedFor(c))))}
                  onSelect={(ids) => setChoices((all) => ({ ...all, [c.id]: ids }))}
                />
              </SwipeCard>
            ))
            .reverse()}
        </View>
      ) : (
        <View className="flex-1 justify-center gap-2 px-6 pb-16">
          <Text className="text-center font-display text-name text-foreground">
            That’s everything for {mealLabels[meal].toLowerCase()}
          </Text>
          <Text className="mb-3 text-center text-body text-muted">
            {history.includes('skipped')
              ? 'Dishes you passed on will be here next time.'
              : 'You can change your picks whenever you like.'}
          </Text>
          {liked > 0 ? (
            <Button
              main
              label="See your picks"
              onPress={() => router.replace({ pathname: '/picks/[meal]', params: { meal } })}
            />
          ) : (
            <Button main label="Back to meals" onPress={goBack} />
          )}
        </View>
      )}

      <NeverSheet
        open={sheetOpen}
        name={asking?.name ?? ''}
        onReason={(reason) => {
          if (asking) setNeverReason(db, meal, asking, reason);
          setSheetOpen(false);
        }}
        onClose={() => setSheetOpen(false)}
      />
    </TaskScreen>
  );
}

type DeckButtonProps = { label: string; icon: IconName; main?: boolean; onPress: () => void };

function DeckButton({ label, icon, main, onPress }: DeckButtonProps) {
  const { tint } = useRoom();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{ backgroundColor: main ? colors.foreground : tint }}
      className="min-h-[66px] flex-1 items-center justify-center gap-0.5 rounded-[18px] active:opacity-70"
    >
      <Icon name={icon} color={main ? colors.background : colors.foreground} />
      <Text className={`font-semibold text-sub ${main ? 'text-background' : 'text-foreground'}`}>
        {label}
      </Text>
    </Pressable>
  );
}
