import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import {
  addDays,
  addMonths,
  dayOfMonth,
  formatDay,
  formatMonth,
  WEEKDAYS,
  weekdayOf,
} from '@/shared/lib/dates';
import { formatRupees } from '@/shared/lib/money';
import { useToday } from '@/shared/lib/use-today';
import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { IconDoor } from '@/shared/ui/icon-door';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';

import { lookOf } from '../kinds';
import {
  daysOf,
  describeRegular,
  getRegular,
  resumeRegular,
  skipDay,
  stopRegular,
  type RegularDay,
} from '../regulars';

export function RegularScreen({ id = 0 }: { id?: number }) {
  const db = useDb();
  const today = useToday();
  const regular = useQuery((d) => getRegular(d, id));
  const [month, setMonth] = useState(() => addMonths(today, 0));
  if (!regular) return <Redirect href="/money" />;

  const { name, kind, fixed, endedOn } = regular;
  const days = daysOf(regular, month, addDays(addMonths(month, 1), -1));
  const counted = days.filter((d) => !d.skipped);
  const total = counted.reduce((sum, d) => sum + d.amount, 0);
  const guessed = counted.some((d) => d.unknown);
  return (
    <TaskScreen
      room="money"
      title={endedOn === null ? describeRegular(regular) : `Until ${formatDay(endedOn)}`}
      action={{
        label: 'Change',
        onPress: () =>
          router.push({
            pathname: '/edit-regular',
            params: { id: String(id) },
          }),
      }}
      wall={
        <View className="flex-row items-center gap-4 px-5 pb-[18px] pt-1">
          <IconDoor {...lookOf(kind, name)} size={66} />
          <View className="flex-1">
            <Text accessibilityRole="header" className="font-display text-name text-foreground">
              {name}
            </Text>
            <Text accessibilityLiveRegion="polite" className="text-body text-foreground">
              {guessed ? 'About ' : ''}
              {formatRupees(total)} for {counted.length} {counted.length === 1 ? 'time' : 'times'}{' '}
              in {formatMonth(month).split(' ')[0]}
            </Text>
          </View>
        </View>
      }
      footer={
        endedOn === null ? (
          <Button label="Stop it from today" onPress={() => stopRegular(db, id, today)} />
        ) : (
          <Button label="Start it again" main onPress={() => resumeRegular(db, id, today)} />
        )
      }
    >
      <View className="flex-row items-center justify-between">
        <Arrow
          label="The month before"
          icon="back"
          onPress={() => setMonth(addMonths(month, -1))}
        />
        <Text accessibilityRole="header" className="font-semibold text-title text-foreground">
          {formatMonth(month)}
        </Text>
        <Arrow
          label="The month after"
          icon="forward"
          onPress={() => setMonth(addMonths(month, 1))}
        />
      </View>
      <Calendar
        month={month}
        days={days}
        today={today}
        onPress={(d) =>
          d.skipped || d.day > today
            ? skipDay(db, id, d.day, !d.skipped)
            : router.push({
                pathname: '/bill',
                params: { regular: String(id), day: d.day },
              })
        }
      />
      <Text className="px-1 text-sub text-muted">
        {days.length === 0
          ? 'It doesn’t come in this month.'
          : fixed
            ? 'Tap a day to change what it cost or skip it. One still to come is skipped right away.'
            : 'Tap a day to say how much it was.'}
      </Text>
    </TaskScreen>
  );
}

type CalendarProps = {
  month: string;
  days: RegularDay[];
  today: string;
  onPress: (day: RegularDay) => void;
};

/** Its days stand out in the month. A skipped one is an empty doorway. */
function Calendar({ month, days, today, onPress }: CalendarProps) {
  const { accent, tint } = useRoom();
  const blanks = weekdayOf(month);
  const count = dayOfMonth(addDays(addMonths(month, 1), -1));
  const rows = Math.ceil((blanks + count) / 7);
  return (
    <View className="gap-1.5">
      <View aria-hidden className="flex-row">
        {WEEKDAYS.map((w) => (
          <Text key={w} className="flex-1 text-center text-meta text-muted">
            {w[0]}
          </Text>
        ))}
      </View>
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} className="flex-row gap-1.5">
          {Array.from({ length: 7 }, (_, column) => {
            const n = row * 7 + column - blanks;
            if (n < 0 || n >= count) return <View key={column} className="h-12 flex-1" />;
            const day = addDays(month, n);
            const found = days.find((d) => d.day === day);
            if (!found) {
              return (
                <View key={column} className="h-12 flex-1 items-center justify-center">
                  <Text className="text-body text-muted">{n + 1}</Text>
                </View>
              );
            }
            const { skipped, unknown } = found;
            const past = day <= today;
            return (
              <Pressable
                key={column}
                accessibilityRole="button"
                accessibilityLabel={`${formatDay(day)}, ${skipped ? 'skipped' : unknown && past ? 'how much was it?' : formatRupees(found.amount)}`}
                accessibilityState={{ selected: !skipped }}
                accessibilityHint={
                  skipped ? 'Puts it back' : day > today ? 'Skips it' : 'Changes what it cost'
                }
                onPress={() => onPress(found)}
                className={`h-12 flex-1 items-center justify-center rounded-b-md pt-1 active:opacity-60 ${skipped ? 'border-2 border-dashed border-off' : ''}`}
                style={{
                  borderTopLeftRadius: 24,
                  borderTopRightRadius: 24,
                  backgroundColor: skipped
                    ? colors.background
                    : unknown && past
                      ? colors.lit
                      : past
                        ? accent
                        : tint,
                }}
              >
                <Text
                  className={`font-semibold text-body ${skipped ? 'text-muted line-through' : 'text-foreground'}`}
                >
                  {n + 1}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

type ArrowProps = {
  label: string;
  icon: 'back' | 'forward';
  onPress: () => void;
};
const Arrow = ({ label, icon, onPress }: ArrowProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    className="h-12 w-12 items-center justify-center active:opacity-60"
  >
    <Icon name={icon} />
  </Pressable>
);
