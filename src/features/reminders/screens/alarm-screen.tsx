import { router } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { BackHandler, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { foodLabels } from '@/features/health/labels';
import { getDoses } from '@/features/health/medicines';
import { countGlasses } from '@/features/health/water';
import { finishChore, getChore, nextAfter } from '@/features/household/chores';
import { getAllDues } from '@/features/household/things';
import * as alarms from '@/shared/alarms/device';
import type { Alarm, AlarmAction, AlarmKind } from '@/shared/alarms/types';
import { useDb } from '@/shared/db/provider';
import { dayKey, formatDay, formatTime, minuteOf, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { feelDone } from '@/shared/lib/touch';
import { useMinute } from '@/shared/lib/use-minute';
import { rooms } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { DEITY_SCENE, DeityScene } from '@/shared/ui/characters/deity-scene';
import { glassMoment, MOMENT_MS, type Item, type Moment } from '@/shared/ui/characters/deity-types';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';

import { waitingAt } from '../plan';
import { getReminderSettings, getWaterSettings } from '../settings';
import { syncReminders } from '../sync';

const looks: Record<AlarmKind, { wall: string; item?: Item }> = {
  chore: { wall: rooms.household.walls[1] },
  check: { wall: rooms.household.walls[1] },
  medicine: { wall: rooms.health.walls[0], item: 'tray' },
  water: { wall: rooms.health.walls[1], item: 'glass' },
  due: { wall: rooms.household.walls[0] },
};

const readingLook: { wall: string; item?: Item } = {
  wall: rooms.devotion.walls[0],
};

/** Everything but the picture and the buttons, in points. */
const REST = 470;

/** "10:20", as on a clock. */
const clock = (time: number) => formatTime(minuteOf(time)).replace(/ .m$/, '');

/** Returns when it was given. By then it is in the database. */
async function giveAnswer(
  db: Parameters<typeof syncReminders>[0],
  id: string,
  action: AlarmAction,
) {
  const at = Date.now();
  await alarms.answer(id, action);
  await syncReminders(db);
  return at;
}

function leave() {
  // Over a locked screen the rest of the app must never show.
  if (alarms.closeIfLocked()) return;
  if (router.canGoBack()) router.back();
  else router.replace('/household');
}

export function AlarmScreen({ id }: { id?: string }) {
  const [alarm] = useState(() => (id ? alarms.getAlarm(id) : null));

  // Also with nothing to show, or the cover would stay on.
  useEffect(() => {
    alarms.alarmReady();
    return alarms.alarmGone;
  }, []);
  useEffect(() => {
    if (!alarm) leave();
  }, [alarm]);

  return alarm ? <Ringing alarm={alarm} /> : null;
}

type Phase =
  | { name: 'ringing' }
  | { name: 'doing'; startedAt: number; until: number }
  | { name: 'done'; title: string; note: string; moment: Moment }
  /** Closes by itself. */
  | { name: 'bye'; title: string; note: string; moment: 'nod' | 'rest' };

/** What is said to someone who leaves it for now. Never a word of blame. */
function byeTo(kind: AlarmKind, action: AlarmAction, at: number): Phase {
  if (action === 'snooze') {
    const note = `I’ll be back at ${clock(at + 10 * 60_000)}`;
    return { name: 'bye', title: 'In a little while', note, moment: 'nod' };
  }
  if (kind === 'due')
    return { name: 'bye', title: 'Good', note: 'It stays on your list', moment: 'nod' };
  return { name: 'bye', title: 'That’s alright', note: 'Skipped this time', moment: 'rest' };
}

function Ringing({ alarm }: { alarm: Alarm }) {
  const db = useDb();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const now = useMinute();
  const [phase, setPhase] = useState<Phase>({ name: 'ringing' });
  const [names, setNames] = useState<string | null>(null);
  const { id, kind } = alarm;
  const { deity, showNames: namesShown } = getReminderSettings(db);
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const close = () => {
    // It must never go back twice.
    clearTimeout(closing.current);
    leave();
  };
  useEffect(() => () => clearTimeout(closing.current), []);
  const reading = id.startsWith('reading:');
  const { wall, item } = reading ? readingLook : looks[kind];
  const today = dayKey(new Date(now));

  const onBack = useEffectEvent(() => {
    alarms.silence(id);
    close();
    return true;
  });
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => onBack());
    return () => back.remove();
  }, []);

  const about = /^(?:chore|check):(\d+):(\d{4}-\d{2}-\d{2})/.exec(id);
  const choreId = Number(about?.[1]);
  const day = about?.[2] ?? today;

  const choreDone = (at: number): Phase => {
    const chore = getChore(db, choreId);
    const next = chore && nextAfter(chore, day > today ? day : today);
    return {
      name: 'done',
      title: 'Well done',
      note: next ? `Next time is ${formatDay(next)}` : (chore?.name ?? ''),
      moment: 'dance',
    };
  };

  const give = async (action: AlarmAction) => {
    feelDone();
    const at = await giveAnswer(db, id, action);
    if (reading && action === 'done') {
      // What someone prays is private too.
      if (await alarms.unlock()) {
        router.replace({ pathname: '/household', params: { tab: 'devotion', from: id } });
      } else leave();
    } else if (kind === 'due' && action === 'done') {
      const due = getAllDues(db).find((d) => d.id === Number(id.split(':')[1]));
      // The page is private, so a locked phone has to be unlocked first.
      if (due && (await alarms.unlock())) {
        router.replace({ pathname: '/thing', params: { id: String(due.thingId) } });
      } else leave();
    } else if (action === 'start' && alarm.check) {
      setPhase({ name: 'doing', startedAt: at, until: at + alarm.check.minutes * 60_000 });
    } else if (action.startsWith('more')) {
      setPhase({ name: 'doing', startedAt: at, until: at + Number(action.slice(4)) * 60_000 });
    } else if (action === 'done') {
      setPhase(choreDone(at));
    } else if (action === 'taken') {
      setPhase({
        name: 'done',
        title: 'శుభమస్తు',
        note: `May all be well. Taken at ${clock(at)}.`,
        moment: 'bless',
      });
    } else if (action === 'drank') {
      const glasses = countGlasses(db, today);
      const { goal } = getWaterSettings(db);
      setPhase({
        name: 'done',
        title: glasses >= goal ? 'That’s your goal' : 'Well done',
        note: `${glasses} of ${goal} glasses today`,
        moment: glassMoment(glasses, goal),
      });
    } else {
      setPhase(byeTo(kind, action, at));
      closing.current = setTimeout(leave, MOMENT_MS.nod);
    }
  };

  const showNames = async () => {
    // Names are private, so a locked phone has to be unlocked to see them.
    if (!(await alarms.unlock())) return;
    const [, doseDay, minute] = id.split(':');
    setNames(
      waitingAt(getDoses(db, doseDay), Number(minute))
        .map(
          (d) =>
            `${d.name}, ${d.dose}${d.food === 'any' ? '' : ` ${foodLabels[d.food].toLowerCase()}`}`,
        )
        .join('\n'),
    );
  };

  const left =
    phase.name === 'doing'
      ? Math.max(0, Math.ceil((phase.until - Math.max(now, phase.startedAt)) / 60_000))
      : 0;
  const scale = Math.max(
    0.5,
    Math.min(
      (width - 40) / DEITY_SCENE.width,
      (height - insets.top - insets.bottom - REST) / DEITY_SCENE.height,
      1.2,
    ),
  );
  const ended = phase.name === 'done' || phase.name === 'bye';
  const title = ended
    ? phase.title
    : phase.name === 'doing'
      ? (alarm.check?.name ?? alarm.body.split(', started')[0])
      : alarm.title;
  const note = ended
    ? phase.note
    : phase.name === 'doing'
      ? `${left} min left, until ${clock(phase.until)}`
      : kind === 'water'
        ? `${countGlasses(db, today)} of ${getWaterSettings(db).goal} so far`
        : alarm.body;

  return (
    <View
      className="flex-1"
      style={{
        backgroundColor: wall,
        paddingTop: insets.top,
        paddingBottom: Math.max(insets.bottom, 12) + 14,
      }}
    >
      <View className="items-center px-6 pt-5">
        <Text
          accessibilityRole="timer"
          maxFontSizeMultiplier={1.1}
          className="font-display text-[72px] leading-[78px] text-foreground"
        >
          {clock(now)}
        </Text>
        <Text className="font-medium text-title text-foreground">
          {WEEKDAYS[weekdayOf(today)]}, {formatDay(today)}
        </Text>
      </View>
      {phase.name !== 'ringing' && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={close}
          className="absolute right-2 h-12 w-12 items-center justify-center active:opacity-60"
          style={{ top: insets.top + 8 }}
        >
          <Icon name="close" />
        </Pressable>
      )}
      <View className="flex-1 items-center justify-center">
        <DeityScene
          name={deity}
          scale={scale}
          item={phase.name === 'ringing' ? item : undefined}
          moment={ended ? phase.moment : 'idle'}
          ringing={phase.name === 'ringing'}
        />
      </View>
      <View accessibilityLiveRegion="assertive" className="items-center px-6">
        <Text
          accessibilityRole="header"
          className="text-center font-display text-[30px] leading-[35px] text-foreground"
        >
          {title}
        </Text>
        <Text className="mt-1 text-center text-title text-foreground">{names ?? note}</Text>
        {kind === 'medicine' && phase.name === 'ringing' && !names && !namesShown && (
          <Pressable
            accessibilityRole="button"
            onPress={showNames}
            className="min-h-11 justify-center px-3 active:opacity-60"
          >
            <Text className="font-semibold text-title text-foreground underline">
              Show the {alarm.title === 'Time for your medicine' ? 'name' : 'names'}
            </Text>
          </Pressable>
        )}
      </View>
      <View className="gap-2.5 px-5 pt-[18px]">
        {phase.name === 'ringing' && (
          <Buttons kind={kind} one={alarm.title === 'Time for your medicine'} onPress={give} />
        )}
        {phase.name === 'doing' && (
          <>
            <Button
              label="I’m done already"
              main
              size="huge"
              onPress={async () => {
                finishChore(db, choreId, day, 'done', Date.now());
                setPhase(choreDone(Date.now()));
                await syncReminders(db);
              }}
            />
            <View className="min-h-[54px] justify-center">
              <Text className="text-center text-body text-foreground">
                You can close this. We’ll check back at {clock(phase.until)}.
              </Text>
            </View>
          </>
        )}
        {phase.name === 'bye' && <View className="h-[126px]" />}
        {phase.name === 'done' && (
          <>
            <Button label="Close" main size="huge" onPress={close} />
            <View className="h-[54px]" />
          </>
        )}
      </View>
    </View>
  );
}

const MAIN: Record<AlarmKind, { action: AlarmAction; label: string }> = {
  chore: { action: 'start', label: 'Start now' },
  check: { action: 'done', label: 'Yes, it’s done' },
  medicine: { action: 'taken', label: 'I’ve taken them' },
  water: { action: 'drank', label: 'I drank it' },
  due: { action: 'done', label: 'See it' },
};
type Other = { action: AlarmAction; label: string; spoken?: string };
const OTHERS: Record<AlarmKind, Other[]> = {
  chore: [
    { action: 'snooze', label: 'In 10 min' },
    { action: 'skip', label: 'Skip this time' },
  ],
  check: [
    { action: 'more5', label: '+5 min', spoken: '5 more minutes' },
    { action: 'more10', label: '+10 min', spoken: '10 more minutes' },
    { action: 'more20', label: '+20 min', spoken: '20 more minutes' },
  ],
  medicine: [
    { action: 'snooze', label: 'In 10 min' },
    { action: 'skip', label: 'Skip' },
  ],
  due: [
    { action: 'snooze', label: 'In 10 min' },
    { action: 'skip', label: 'Got it' },
  ],
  water: [
    { action: 'snooze', label: 'In 10 min' },
    { action: 'skip', label: 'Skip this one' },
  ],
};

type ButtonsProps = {
  kind: AlarmKind;
  /** A single medicine. */
  one: boolean;
  onPress: (action: AlarmAction) => void;
};

function Buttons({ kind, one, onPress }: ButtonsProps) {
  // One answer only, however fast the taps.
  const [given, setGiven] = useState(false);
  const press = (action: AlarmAction) => {
    setGiven(true);
    onPress(action);
  };
  return (
    <>
      <Button
        label={one ? 'I’ve taken it' : MAIN[kind].label}
        main
        size="huge"
        disabled={given}
        onPress={() => press(MAIN[kind].action)}
      />
      <View className="flex-row gap-2.5">
        {OTHERS[kind].map(({ action, label, spoken }) => (
          <Button
            key={action}
            label={label}
            accessibilityLabel={spoken}
            onWall
            disabled={given}
            className="flex-1"
            onPress={() => press(action)}
          />
        ))}
      </View>
    </>
  );
}
