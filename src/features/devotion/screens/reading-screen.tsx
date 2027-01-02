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
import { addDays, formatDayFrom } from '@/shared/lib/dates';
import { useAwake } from '@/shared/lib/use-awake';
import { useToday } from '@/shared/lib/use-today';
import { Zoomable } from '@/shared/papers/zoomable';
import { rooms } from '@/shared/theme/colors';
import { RoomContext, useRoom } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Lamp } from '@/shared/ui/lamp';
import { ScreenHeader } from '@/shared/ui/screen-header';
import { Sheet } from '@/shared/ui/sheet';
import { Text } from '@/shared/ui/text';

import { Beads } from '../components/beads';
import { ROUND } from '../constants';
import {
  addReads,
  formatCount,
  getDaysRead,
  getReading,
  getReadingPage,
  getReadings,
  isCounted,
  nextUp,
  setPage,
  type Reading,
} from '../readings';
import { changeDevotionSettings, getDevotionSettings, LARGEST, SMALLEST } from '../settings';

const HOME = { pathname: '/household', params: { tab: 'devotion' } } as const;
/** So a finger knows without looking. */
const LONG_BUZZ = 450;
/** A second tap this soon after finishing is a slip, not another reading. */
const SLIP_MS = 1500;
/** Counts are saved once the tapping rests, as each save replans every reminder. */
const REST_MS = 1500;

export function ReadingScreen({ id = 0 }: { id?: number }) {
  const today = useToday();
  return <Today key={`${id}:${today}`} id={id} today={today} />;
}

/** One day of it. A new day starts again from nothing. */
function Today({ id, today }: { id: number; today: string }) {
  const insets = useSafeAreaInsets();
  useAwake();
  const { reading, next } = useQuery((d) => {
    const found = getReading(d, id, today);
    return { reading: found, next: found && nextUp(getReadings(d, today), found) };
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

/** On to the next one not read yet today. */
const Onward = ({ next }: { next?: Reading }) =>
  next ? (
    <Button
      label={`Next: ${next.name}`}
      onPress={() => router.replace({ pathname: '/reading', params: { id: String(next.id) } })}
    />
  ) : null;

type CountsProps = { id: number; today: string; count: number; total: number };

/** How often it was read. Only to look at: nothing here changes it. */
function Counts({ id, today, count, total }: CountsProps) {
  const { tint } = useRoom();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${formatCount(count)} today, ${formatCount(total)} total`}
        accessibilityHint="Shows each day"
        disabled={total === 0}
        onPress={() => setOpen(true)}
        className="flex-row rounded-[18px] py-2.5 active:opacity-70"
        style={{ backgroundColor: tint }}
      >
        {[
          { label: 'Today', n: count },
          { label: 'Total', n: total },
        ].map(({ label, n }) => (
          <View key={label} className="flex-1 items-center">
            <Text className="text-sub text-muted">{label}</Text>
            <Text
              accessibilityLiveRegion="polite"
              className="font-display text-heading text-foreground"
            >
              {formatCount(n)}
            </Text>
          </View>
        ))}
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title="Each day">
        {open && <Days id={id} today={today} />}
      </Sheet>
    </>
  );
}

const DAYS_SHOWN = 30;

function Days({ id, today }: { id: number; today: string }) {
  const { height } = useWindowDimensions();
  const days = useQuery((d) => getDaysRead(d, id, DAYS_SHOWN));
  const nameOf = (day: string) =>
    day === today
      ? 'Today'
      : day === addDays(today, -1)
        ? 'Yesterday'
        : formatDayFrom(day, today);
  return (
    <ScrollView style={{ maxHeight: height * 0.5 }}>
      {days.map(({ day, count }) => (
        <View key={day} className="min-h-11 flex-row items-center justify-between px-2">
          <Text className="text-title text-foreground">{nameOf(day)}</Text>
          <Text className="font-semibold text-title text-foreground">{formatCount(count)}</Text>
        </View>
      ))}
      {days.length === DAYS_SHOWN && (
        <Text className="py-2 text-center text-sub text-muted">
          The latest {DAYS_SHOWN} days it was read
        </Text>
      )}
    </ScrollView>
  );
}

/** The button at the end of the words or the book. Reaching it is what counts one. */
function useFinish({ reading, today }: Props, onAgain: () => void) {
  const db = useDb();
  const last = useRef(0);
  return () => {
    const now = Date.now();
    if (now - last.current < SLIP_MS) return;
    last.current = now;
    addReads(db, reading.id, today, 1, now);
    Vibration.vibrate(60);
    onAgain();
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
  const { id, words, otherWords, count, total } = reading;
  const both = otherWords !== '';
  const { size } = settings;
  const resize = (by: number) =>
    changeDevotionSettings(db, { size: Math.min(LARGEST, Math.max(SMALLEST, size + by)) });

  return (
    <>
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
            {both && settings.other ? otherWords : words}
          </Text>
        </View>
        <View
          className="items-center gap-2 rounded-b-[18px] px-4 pb-4 pt-6"
          style={{ backgroundColor: tint, borderTopLeftRadius: 180, borderTopRightRadius: 180 }}
        >
          <Lamp on={count > 0} size={92} alive />
          <Text className="text-sub text-muted">The screen stays on while you read</Text>
        </View>
        <View className="-mt-3 gap-2.5">
          <Button label="I’ve read it" main onPress={finish} />
          <Counts id={id} today={today} count={count} total={total} />
          {count > 0 && <Onward next={next} />}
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
  const { id, name, pages, count, total } = reading;
  const page = Math.min(reading.page, pages - 1);
  const go = (to: number) => setPage(db, id, to);
  const finish = useFinish(props, () => go(0));
  const last = page === pages - 1;
  return (
    <>
      <Page key={page} id={id} page={page} label={`${name}, page ${page + 1} of ${pages}`} />
      <Text accessibilityLiveRegion="polite" className="py-2 text-center text-sub text-muted">
        Page {page + 1} of {pages}. Pinch to look closer.
      </Text>
      <View className="gap-2.5 px-4 pt-1" style={{ paddingBottom: bottom }}>
        <View className="flex-row gap-2">
          <Button
            label="Back"
            disabled={page === 0}
            onPress={() => go(page - 1)}
            className="flex-1"
          />
          {last ? (
            <Button label="I’ve read it" main className="flex-[2]" onPress={finish} />
          ) : (
            <Button label="Next page" main className="flex-[2]" onPress={() => go(page + 1)} />
          )}
        </View>
        {/* Only between readings, so the page has the room. */}
        {(page === 0 || last) && <Counts id={id} today={today} count={count} total={total} />}
        {page === 0 && count > 0 && <Onward next={next} />}
      </View>
    </>
  );
}

function Page({ id, page, label }: { id: number; page: number; label: string }) {
  const data = useQuery((d) => getReadingPage(d, id, page));
  return data ? <Zoomable data={data} label={label} /> : <View className="flex-1" />;
}

/** A tap for each time. The beads go round every 108. */
function Counting({ reading, today, next }: Props) {
  const db = useDb();
  const { width, height } = useWindowDimensions();
  const bottom = useBottom();
  const { id, words } = reading;
  // What was there on opening. Taps are added to it here, and saved together.
  const [before] = useState({ count: reading.count, total: reading.total });
  const [taps, setTaps] = useState(0);
  const saved = useRef(0);
  const count = before.count + taps;
  const ring = Math.max(190, Math.min(width - 32, height - 430, 380));

  const keep = useEffectEvent(() => {
    addReads(db, id, today, taps - saved.current, Date.now());
    saved.current = taps;
  });
  useEffect(() => {
    const rest = setTimeout(() => keep(), REST_MS);
    return () => clearTimeout(rest);
  }, [taps]);
  useEffect(() => {
    const away = AppState.addEventListener('change', (state) => state !== 'active' && keep());
    return () => {
      away.remove();
      keep();
    };
  }, []);

  const one = () => {
    setTaps(taps + 1);
    if ((count + 1) % ROUND === 0) Vibration.vibrate(LONG_BUZZ);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Count one. ${formatCount(count)} today`}
        onPress={one}
        className="flex-1 items-center justify-evenly gap-3 px-4 active:opacity-80"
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
            {/* Full at 108, and empty again from the next. */}
            <Beads size={ring} done={count === 0 ? 0 : ((count - 1) % ROUND) + 1} goal={ROUND} />
          </View>
          <Lamp on={count > 0} size={56} alive />
          <Text
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={1}
            numberOfLines={1}
            adjustsFontSizeToFit
            className="px-8 font-display text-foreground"
            style={{ fontSize: ring * 0.26, lineHeight: ring * 0.29 }}
          >
            {formatCount(count)}
          </Text>
          <Text className="text-title text-muted">today</Text>
        </View>
        <Text className="text-center text-body text-muted">
          Tap anywhere to count. It buzzes at every {ROUND}.
        </Text>
      </Pressable>
      <View className="gap-2.5 px-4 pt-3" style={{ paddingBottom: bottom }}>
        <Counts id={id} today={today} count={count} total={before.total + taps} />
        {count > 0 && <Onward next={next} />}
      </View>
    </>
  );
}
