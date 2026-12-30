import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { getDiet } from '@/shared/profile/diet';
import { colors } from '@/shared/theme/colors';
import { Icon } from '@/shared/ui/icon';
import { Pill } from '@/shared/ui/pill';
import { goBack, ScreenHeader } from '@/shared/ui/screen-header';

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

function progressText(count: number) {
  if (count >= PICKS_FOR_A_WEEK) return `${count} picked, enough for a week`;
  return `${count} picked, ${PICKS_FOR_A_WEEK - count} more to avoid repeats`;
}

export function DeckScreen({ meal }: { meal: MealType }) {
  const db = useDb();
  const insets = useSafeAreaInsets();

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

  return (
    <View
      className="flex-1 bg-background"
      style={{ paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) }}
    >
      <ScreenHeader title={mealLabels[meal]} action={{ label: 'Done', onPress: goBack }} />

      <View className="px-4">
        <View aria-hidden className="flex-row gap-1">
          {Array.from({ length: PICKS_FOR_A_WEEK }, (_, i) => (
            <View
              key={i}
              className={`h-[3px] flex-1 rounded-full ${i < liked ? 'bg-foreground' : 'bg-line'}`}
            />
          ))}
        </View>
        <View className="h-11 flex-row items-center justify-between">
          <Text accessibilityLiveRegion="polite" className="text-body text-muted">
            {progressText(liked)}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: index === 0 }}
            disabled={index === 0}
            onPress={undo}
            className={`h-11 justify-center pl-4 active:opacity-60 ${index === 0 ? 'opacity-40' : ''}`}
          >
            <Text className="text-body font-semibold text-foreground">Undo</Text>
          </Pressable>
        </View>
      </View>

      {card ? (
        <>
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
          <View className="flex-row justify-between px-10 pt-2">
            <DeckButton label="Never" icon="close" onPress={() => front.current?.swipe('left')} />
            <DeckButton label="Not now" icon="forward" quiet onPress={() => record('skipped')} />
            <DeckButton
              label="Like"
              icon="heart"
              filled
              onPress={() => front.current?.swipe('right')}
            />
          </View>
        </>
      ) : (
        <View className="flex-1 items-center justify-center gap-2 px-8">
          <Text className="text-center text-heading font-semibold text-foreground">
            That’s everything for {mealLabels[meal].toLowerCase()}
          </Text>
          <Text className="mb-3 text-center text-body text-muted">
            {history.includes('skipped')
              ? 'Dishes you passed on will be here next time.'
              : 'You can change your picks whenever you like.'}
          </Text>
          {liked > 0 ? (
            <Pill
              filled
              label="See your picks"
              onPress={() => router.replace({ pathname: '/picks/[meal]', params: { meal } })}
            />
          ) : (
            <Pill filled label="Back to meals" onPress={goBack} />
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
    </View>
  );
}

type DeckButtonProps = {
  label: string;
  icon: 'close' | 'forward' | 'heart';
  filled?: boolean;
  quiet?: boolean;
  onPress: () => void;
};

function DeckButton({ label, icon, filled, quiet, onPress }: DeckButtonProps) {
  const border = filled ? 'border-foreground bg-foreground' : quiet ? 'border-line' : 'border-outline';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="items-center gap-1.5 active:opacity-70"
    >
      <View className={`h-[60px] w-[60px] items-center justify-center rounded-full border ${border}`}>
        <Icon
          name={icon}
          size={24}
          color={filled ? colors.background : quiet ? colors.muted : colors.foreground}
        />
      </View>
      <Text className="text-meta text-foreground">{label}</Text>
    </Pressable>
  );
}
