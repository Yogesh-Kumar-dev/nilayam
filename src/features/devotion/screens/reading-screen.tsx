import { Redirect, router } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState, type ComponentRef } from 'react';
import {
  AppState,
  Pressable,
  ScrollView,
  useWindowDimensions,
  Vibration,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatTime, minuteOf } from '@/shared/lib/dates';
import { useAwake } from '@/shared/lib/use-awake';
import { useToday } from '@/shared/lib/use-today';
import { Zoomable } from '@/shared/papers/zoomable';
import { rooms } from '@/shared/theme/colors';
import { RoomContext, useRoom } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { goBack, ScreenHeader } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';

import { Beads } from '../components/beads';
import { Lamp } from '../components/lamp';
import {
  getReading,
  getReadingPage,
  getReadings,
  isCounted,
  lightLamp,
  nextUp,
  putOut,
  setCount,
  setPage,
  type Reading,
} from '../readings';
import { changeDevotionSettings, getDevotionSettings, LARGEST, SMALLEST } from '../settings';

const HOME = { pathname: '/household', params: { tab: 'devotion' } } as const;
/** So a finger knows without looking. */
const LONG_BUZZ = 450;

export function ReadingScreen({ id = 0 }: { id?: number }) {
  // A lamp belongs to the day the reading was opened on, even past midnight.
  const now = useToday();
  const [today] = useState(now);
  const insets = useSafeAreaInsets();
  useAwake();
  const { reading, next } = useQuery((d) => {
    const found = getReading(d, id, today);
    return { reading: found, next: found && nextUp(getReadings(d, today), found, today) };
  });
  if (!reading) return <Redirect href={HOME} />;

  const props: Props = { reading, today, next };
  return (
    <RoomContext value={rooms.devotion}>
      <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
        <ScreenHeader
          title={reading.name}
          action={{
            label: 'Change',
            onPress: () => router.push({ pathname: '/edit-reading', params: { id: String(id) } }),
          }}
        />
        {isCounted(reading) ? (
          <Counting {...props} />
        ) : reading.way === 'pages' ? (
          <Book {...props} />
        ) : (
          <Words {...props} />
        )}
      </View>
    </RoomContext>
  );
}

type Props = { reading: Reading; today: string; next?: Reading };

const useBottom = () => Math.max(useSafeAreaInsets().bottom + 8, 20);

/** On to the next one, or back to the room once they are all lit. */
const Onward = ({ next }: { next?: Reading }) => (
  <Button
    label={next ? `Next: ${next.name}` : 'Back to the room'}
    main
    onPress={() =>
      next ? router.replace({ pathname: '/reading', params: { id: String(next.id) } }) : goBack()
    }
  />
);

const PutOut = ({ reading, today }: { reading: Reading; today: string }) => {
  const db = useDb();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => putOut(db, reading.id, today)}
      className="min-h-11 items-center justify-center active:opacity-60"
    >
      <Text className="font-semibold text-body text-foreground">Put the lamp out</Text>
    </Pressable>
  );
};

/** The button at the end of the words or the book. Read three times, it asks three times. */
function useFinish({ reading, today }: Props, onAgain: () => void) {
  const db = useDb();
  const { id, times, count } = reading;
  const last = count + 1 >= times;
  return {
    label: last ? 'Light the lamp' : `Read ${count + 1} of ${times}`,
    press: () => {
      if (times > 1) setCount(db, id, today, count + 1);
      if (last) lightLamp(db, id, today, Date.now());
      else onAgain();
    },
  };
}

function Words(props: Props) {
  const { reading, next, today } = props;
  const db = useDb();
  const { tint } = useRoom();
  const bottom = useBottom();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const settings = useQuery(getDevotionSettings);
  const finish = useFinish(props, () => scroller.current?.scrollTo({ y: 0, animated: true }));
  const { words, otherWords, litAt, way, name } = reading;
  const both = otherWords !== '';
  const { size } = settings;
  const resize = (by: number) =>
    changeDevotionSettings(db, { size: Math.min(LARGEST, Math.max(SMALLEST, size + by)) });

  return (
    <>
      {way === 'words' && (
        <View className="flex-row justify-end gap-2 px-4 pt-1">
          {both && (
            <Tool
              label={settings.other ? 'First letters' : 'Other letters'}
              text={settings.other ? 'First letters' : 'Other letters'}
              onPress={() => changeDevotionSettings(db, { other: !settings.other })}
            />
          )}
          <Tool
            label="Smaller words"
            text="A"
            size={15}
            off={size <= SMALLEST}
            onPress={() => resize(-2)}
          />
          <Tool
            label="Bigger words"
            text="A"
            size={23}
            off={size >= LARGEST}
            onPress={() => resize(2)}
          />
        </View>
      )}
      <ScrollView
        ref={scroller}
        className="flex-1"
        contentContainerClassName="grow gap-6 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: bottom }}
      >
        <View className="grow justify-center px-2">
          <Text
            selectable
            maxFontSizeMultiplier={1.2}
            className="text-center font-semibold text-foreground"
            // Room above and below for the signs of Indian scripts.
            style={{ fontSize: size, lineHeight: size * 1.85 }}
          >
            {way === 'heart' ? name : both && settings.other ? otherWords : words}
          </Text>
        </View>
        <View
          className="items-center gap-2 rounded-b-[18px] px-4 pb-4 pt-6"
          style={{ backgroundColor: tint, borderTopLeftRadius: 180, borderTopRightRadius: 180 }}
        >
          <Lamp on={litAt !== null} size={92} alive />
          <Text accessibilityLiveRegion="polite" className="text-sub text-muted">
            {litAt !== null
              ? `Lit at ${formatTime(minuteOf(litAt))}`
              : 'The screen stays on while you read'}
          </Text>
        </View>
        <View className="-mt-3">
          {litAt === null ? (
            <Button label={finish.label} main onPress={finish.press} />
          ) : (
            <>
              <Onward next={next} />
              <PutOut reading={reading} today={today} />
            </>
          )}
        </View>
      </ScrollView>
    </>
  );
}

type ToolProps = { label: string; text: string; size?: number; off?: boolean; onPress: () => void };

const Tool = ({ label, text, size = 15, off, onPress }: ToolProps) => {
  const { tint } = useRoom();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={off}
      onPress={onPress}
      className={`h-12 min-w-12 items-center justify-center rounded-[14px] px-3 active:opacity-60 ${off ? 'opacity-40' : ''}`}
      style={{ backgroundColor: tint }}
    >
      <Text
        maxFontSizeMultiplier={1}
        className="font-semibold text-foreground"
        style={{ fontSize: size, lineHeight: 28 }}
      >
        {text}
      </Text>
    </Pressable>
  );
};

function Book(props: Props) {
  const { reading, today, next } = props;
  const db = useDb();
  const bottom = useBottom();
  const { id, name, pages, litAt } = reading;
  const page = Math.min(reading.page, pages - 1);
  const go = (to: number) => setPage(db, id, to);
  const finish = useFinish(props, () => go(0));
  const last = page === pages - 1;
  return (
    <>
      <Page key={page} id={id} page={page} label={`${name}, page ${page + 1} of ${pages}`} />
      <Text accessibilityLiveRegion="polite" className="py-2 text-center text-sub text-muted">
        {litAt !== null
          ? `Lit at ${formatTime(minuteOf(litAt))}`
          : `Page ${page + 1} of ${pages}. Pinch to look closer.`}
      </Text>
      <View className="gap-1 px-4 pt-1" style={{ paddingBottom: bottom }}>
        {litAt !== null && last ? (
          <>
            <View className="items-center pb-2">
              <Lamp on size={64} alive />
            </View>
            <Onward next={next} />
            <PutOut reading={reading} today={today} />
          </>
        ) : (
          <View className="flex-row gap-2">
            <Button
              label="Back"
              disabled={page === 0}
              onPress={() => go(page - 1)}
              className="flex-1"
            />
            {last ? (
              <Button
                label={finish.label}
                main
                className="flex-[2]"
                onPress={() => {
                  finish.press();
                }}
              />
            ) : (
              <Button label="Next page" main className="flex-[2]" onPress={() => go(page + 1)} />
            )}
          </View>
        )}
      </View>
    </>
  );
}

function Page({ id, page, label }: { id: number; page: number; label: string }) {
  const data = useQuery((d) => getReadingPage(d, id, page));
  return data ? <Zoomable data={data} label={label} /> : <View className="flex-1" />;
}

function Counting({ reading, today, next }: Props) {
  const db = useDb();
  const { width, height } = useWindowDimensions();
  const bottom = useBottom();
  const { id, times, words, litAt } = reading;
  const [goal, setGoal] = useState(times);
  const [n, setN] = useState(litAt !== null ? times : Math.min(reading.count, times));
  const lit = litAt !== null;
  const done = n >= goal;
  const ring = Math.max(190, Math.min(width - 32, height - 440, 380));

  // Kept on leaving, not on each tap, which would replan every reminder each time.
  const keep = useEffectEvent(() => {
    if (!done && n !== reading.count) setCount(db, id, today, n);
  });
  useEffect(() => {
    const away = AppState.addEventListener('change', (state) => state !== 'active' && keep());
    return () => {
      away.remove();
      keep();
    };
  }, []);

  const finish = () => {
    Vibration.vibrate(LONG_BUZZ);
    setCount(db, id, today, goal);
    lightLamp(db, id, today, Date.now());
  };
  const one = () => {
    if (done) return;
    setN(n + 1);
    if (n + 1 === goal) finish();
  };
  const goals = [...new Set([11, 21, 108, times])].sort((a, b) => a - b);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Count one. ${n} of ${goal}`}
        disabled={done}
        onPress={one}
        className="flex-1 items-center justify-center gap-4 px-4"
      >
        {words !== '' && (
          <Text
            maxFontSizeMultiplier={1.1}
            numberOfLines={5}
            adjustsFontSizeToFit
            className="text-center font-semibold text-foreground"
            style={{ fontSize: 22, lineHeight: 38 }}
          >
            {words}
          </Text>
        )}
        <View style={{ width: ring, height: ring }} className="items-center justify-center">
          <View className="absolute inset-0">
            <Beads size={ring} done={n} goal={goal} />
          </View>
          {done && <Lamp on={lit} size={64} alive />}
          <Text
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={1}
            className="font-display text-foreground"
            style={{ fontSize: ring * 0.26, lineHeight: ring * 0.29 }}
          >
            {n}
          </Text>
          <Text className="text-title text-muted">of {goal}</Text>
        </View>
        <Text className="text-body text-muted">
          {done ? 'Done for today' : 'Tap anywhere to count. It buzzes at the end.'}
        </Text>
      </Pressable>
      <View className="gap-1 px-4 pt-3" style={{ paddingBottom: bottom }}>
        {done ? (
          <Onward next={next} />
        ) : (
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel="How many for now"
            className="flex-row gap-2"
          >
            {goals.map((g) => (
              <Chip
                key={g}
                label={String(g)}
                on={g === goal}
                role="radio"
                wide
                compact
                onPress={() => {
                  setGoal(g);
                  // Fewer than are already counted would be done at once.
                  if (n >= g) setN(0);
                }}
              />
            ))}
          </View>
        )}
        <Pressable
          accessibilityRole="button"
          disabled={n === 0}
          onPress={() => {
            if (lit) putOut(db, id, today);
            setN(n - 1);
          }}
          className={`min-h-12 items-center justify-center active:opacity-60 ${n === 0 ? 'opacity-40' : ''}`}
        >
          <Text className="font-semibold text-body text-foreground">Take one back</Text>
        </Pressable>
      </View>
    </>
  );
}
