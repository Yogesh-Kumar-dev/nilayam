import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatTime, timeOn } from '@/shared/lib/dates';
import { useMinute } from '@/shared/lib/use-minute';
import { askToNotify } from '@/shared/notifications/device';
import { useNotificationStatus } from '@/shared/notifications/use-status';
import { colors } from '@/shared/theme/colors';
import { Choices, Section, ValueRow } from '@/shared/ui/form';
import { Pill } from '@/shared/ui/pill';
import { TimeSheet } from '@/shared/ui/time-sheet';
import { ToggleRow } from '@/shared/ui/toggle-row';

import { BlockedNotice } from '../components/blocked-notice';
import { changeWaterSettings, getWaterSettings } from '../settings';
import { syncReminders } from '../sync';
import { countGlasses, drinkGlass, undoGlass, waterTimes } from '../water';

const MIN_GOAL = 1;
const MAX_GOAL = 16;
const EVERY = [
  { value: '60', label: 'Every hour' },
  { value: '120', label: '2 hours' },
  { value: '180', label: '3 hours' },
] as const;

export function WaterTab({ today }: { today: string }) {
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

  const { goal, remind, everyMinutes, from, to } = water;
  const next = waterTimes(water).find((time) => timeOn(today, time) > now);
  const note =
    glasses >= goal
      ? 'That’s your goal for today'
      : remind && status?.allowed && next !== undefined
        ? `Next reminder at ${formatTime(next)}`
        : `${goal - glasses} more to reach your goal`;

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
    <View className="flex-1">
      <ScrollView className="flex-1" contentContainerClassName="pb-6">
        <View className="items-center gap-4 border-b border-line px-4 pb-3 pt-6">
          <View className="items-center">
            <Text
              accessibilityLiveRegion="polite"
              className="text-heading font-semibold text-foreground"
            >
              {glasses} of {goal} {goal === 1 ? 'glass' : 'glasses'}
            </Text>
            <Text className="text-body text-muted">{note}</Text>
          </View>
          <View aria-hidden className="flex-row flex-wrap justify-center gap-1.5">
            {Array.from({ length: goal }, (_, i) => (
              <Glass key={i} full={i < glasses} />
            ))}
          </View>
          <Pill
            label="I drank a glass"
            filled
            className="w-full"
            onPress={() => drinkGlass(db, today, Date.now())}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: glasses === 0 }}
            disabled={glasses === 0}
            onPress={() => undoGlass(db, today)}
            className={`-mt-2 h-11 justify-center px-4 active:opacity-60 ${glasses === 0 ? 'opacity-40' : ''}`}
          >
            <Text className="text-body font-semibold text-foreground">Undo</Text>
          </Pressable>
        </View>

        <ToggleRow
          label="Remind me"
          detail="Stops for the day when you reach your goal"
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
        <View className="flex-row items-center gap-3 border-b border-line p-4">
          <Text className="flex-1 text-body font-semibold text-foreground">Glasses a day</Text>
          <Pill
            label="−"
            accessibilityLabel="One glass less"
            size="small"
            disabled={goal <= MIN_GOAL}
            onPress={() => changeWaterSettings(db, { goal: goal - 1 })}
          />
          <Text
            accessibilityLiveRegion="polite"
            className="w-7 text-center text-body font-semibold text-foreground"
          >
            {goal}
          </Text>
          <Pill
            label="+"
            accessibilityLabel="One glass more"
            size="small"
            disabled={goal >= MAX_GOAL}
            onPress={() => changeWaterSettings(db, { goal: goal + 1 })}
          />
        </View>
        {remind && (
          <>
            <Section label="How often">
              <Choices
                label="How often"
                options={EVERY}
                value={String(everyMinutes) as (typeof EVERY)[number]['value']}
                onChange={(value) => changeWaterSettings(db, { everyMinutes: Number(value) })}
              />
            </Section>
            <ValueRow label="From" value={formatTime(from)} onPress={() => edit('from')} />
            <ValueRow label="Until" value={formatTime(to)} onPress={() => edit('to')} />
          </>
        )}
      </ScrollView>
      <TimeSheet
        key={opened}
        open={open}
        name={editing === 'from' ? 'Start' : 'Stop'}
        value={water[editing]}
        onSave={saveTime}
        onClose={() => setOpen(false)}
      />
    </View>
  );
}

const Glass = ({ full }: { full: boolean }) => (
  <Svg width={34} height={34} viewBox="0 0 24 24">
    <Path
      d="M6 4h12l-1.6 16.2a1 1 0 0 1-1 .8H8.6a1 1 0 0 1-1-.8Z"
      fill={full ? colors.water : 'none'}
      stroke={full ? colors.water : colors.outline}
      strokeWidth={1.6}
      strokeLinejoin="round"
    />
  </Svg>
);
