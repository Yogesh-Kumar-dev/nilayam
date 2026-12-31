import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Blessing } from '@/features/reminders/components/blessing';
import { BlockedNotice } from '@/features/reminders/components/blocked-notice';
import { WaterFriend } from '@/features/reminders/components/water-friend';
import { changeWaterSettings, getWaterSettings } from '@/features/reminders/settings';
import { syncReminders } from '@/features/reminders/sync';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatTime, timeOn } from '@/shared/lib/dates';
import { feelDone } from '@/shared/lib/touch';
import { useMinute } from '@/shared/lib/use-minute';
import { useToday } from '@/shared/lib/use-today';
import { askToNotify } from '@/shared/notifications/device';
import { useNotificationStatus } from '@/shared/notifications/use-status';
import { Button } from '@/shared/ui/button';
import { Choices, Section, ValueRow } from '@/shared/ui/form';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';
import { TimeSheet } from '@/shared/ui/time-sheet';
import { ToggleRow } from '@/shared/ui/toggle';

import { countGlasses, drinkGlass, undoGlass, waterTimes } from '../water';

const MIN_GOAL = 1;
const MAX_GOAL = 16;
const EVERY = [
  { value: '60', label: 'Every hour' },
  { value: '120', label: '2 hours' },
  { value: '180', label: '3 hours' },
] as const;

export function WaterScreen() {
  const today = useToday();
  // Yesterday's glasses don't count today.
  return (
    <TaskScreen room="health" title="Water">
      <Water key={today} today={today} />
    </TaskScreen>
  );
}

function Water({ today }: { today: string }) {
  const db = useDb();
  const now = useMinute();
  const { status, refresh } = useNotificationStatus();
  const { glasses, water } = useQuery((d) => ({
    glasses: countGlasses(d, today),
    water: getWaterSettings(d),
  }));
  const [editing, setEditing] = useState<'from' | 'to'>('from');
  const [open, setOpen] = useState(false);
  // A new key each time it opens, so the sheet starts from the current value.
  const [opened, setOpened] = useState(0);

  const [drank, setDrank] = useState<number | null>(null);
  const [feast, setFeast] = useState(false);

  const { goal, remind, everyMinutes, from, to } = water;
  const next = waterTimes(water).find((time) => timeOn(today, time) > now);
  const often = everyMinutes === 60 ? 'Every hour' : `Every ${everyMinutes / 60} hours`;
  const note =
    glasses >= goal
      ? 'Every window is lit. That’s your goal.'
      : remind && status?.allowed && next !== undefined
        ? `Next reminder at ${formatTime(next)}`
        : 'Each glass lights a window';

  const edit = (which: typeof editing) => {
    setEditing(which);
    setOpened((n) => n + 1);
    setOpen(true);
  };
  const saveTime = (time: number) => {
    // The day must start before it ends, so move the other one if they cross.
    const change =
      editing === 'from'
        ? { from: time, to: Math.max(to, time) }
        : { to: time, from: Math.min(from, time) };
    changeWaterSettings(db, change);
    setOpen(false);
  };

  return (
    <>
      <Tile className="gap-3.5 rounded-3xl px-4 pb-1.5 pt-[18px]">
        <View className="flex-row items-center gap-3">
          <View className="flex-1">
            <Text
              accessibilityLiveRegion="polite"
              className="font-display text-[30px] leading-9 text-foreground"
            >
              {glasses} of {goal} {goal === 1 ? 'glass' : 'glasses'}
            </Text>
            <Text className="text-body text-muted">{note}</Text>
          </View>
          <WaterFriend width={104} drank={drank} goal={goal} />
        </View>
        <Panes goal={goal} glasses={glasses} />
        <View>
          <Button
            label="I drank a glass"
            main
            onPress={() => {
              feelDone();
              drinkGlass(db, today, Date.now());
              setDrank(glasses + 1);
              if (glasses + 1 === goal) setFeast(true);
            }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: glasses === 0 }}
            disabled={glasses === 0}
            onPress={() => {
              undoGlass(db, today);
              setDrank(null);
            }}
            className={`h-12 items-center justify-center active:opacity-60 ${glasses === 0 ? 'opacity-40' : ''}`}
          >
            <Text className="font-semibold text-body text-foreground">Undo</Text>
          </Pressable>
        </View>
      </Tile>

      <ToggleRow
        label="Remind me"
        detail={remind ? `${often}, ${formatTime(from)} to ${formatTime(to)}` : 'Off'}
        value={remind}
        onChange={async (on) => {
          changeWaterSettings(db, { remind: on });
          if (on) {
            await askToNotify();
            refresh();
            await syncReminders(db);
          }
        }}
      />
      {remind && <BlockedNotice status={status} onChange={refresh} />}
      <Tile className="flex-row items-center gap-3 px-3.5 py-2.5">
        <Lines title="Glasses a day" />
        <Button
          label="−"
          accessibilityLabel="One glass less"
          size="small"
          disabled={goal <= MIN_GOAL}
          onPress={() => changeWaterSettings(db, { goal: goal - 1 })}
        />
        <Text
          accessibilityLiveRegion="polite"
          className="w-7 text-center font-display text-[20px] leading-6 text-foreground"
        >
          {goal}
        </Text>
        <Button
          label="+"
          accessibilityLabel="One glass more"
          size="small"
          disabled={goal >= MAX_GOAL}
          onPress={() => changeWaterSettings(db, { goal: goal + 1 })}
        />
      </Tile>
      {remind && (
        <>
          <Section label="How often?">
            <Choices
              label="How often?"
              options={EVERY}
              value={String(everyMinutes) as (typeof EVERY)[number]['value']}
              onChange={(value) => changeWaterSettings(db, { everyMinutes: Number(value) })}
              wide
            />
          </Section>
          <ValueRow label="From" value={formatTime(from)} onPress={() => edit('from')} />
          <ValueRow label="Until" value={formatTime(to)} onPress={() => edit('to')} />
          <Text className="px-1 text-sub text-muted">
            Reminders stop for the day when you reach your goal.
          </Text>
        </>
      )}
      {feast && <Blessing moment="feast" onClose={() => setFeast(false)} />}
      <TimeSheet
        key={opened}
        open={open}
        name={editing === 'from' ? 'Start' : 'Stop'}
        value={water[editing]}
        onSave={saveTime}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

/** A window for each glass, eight to a row. */
const Panes = ({ goal, glasses }: { goal: number; glasses: number }) => {
  const across = Math.min(goal, 8);
  const rows = Math.ceil(goal / 8);
  return (
    <View aria-hidden className="gap-1.5">
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} className="flex-row gap-1.5">
          {Array.from({ length: across }, (_, column) => {
            const i = row * 8 + column;
            if (i >= goal) return <View key={i} className="flex-1" />;
            return (
              <View
                key={i}
                style={{ height: rows > 1 ? 54 : 74 }}
                className={`max-w-16 flex-1 rounded-b-lg rounded-t-[32px] border-2 ${
                  i < glasses ? 'border-foreground bg-lit' : 'border-faint bg-background'
                }`}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
};
