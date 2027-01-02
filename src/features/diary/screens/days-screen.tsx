import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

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
import { useToday } from '@/shared/lib/use-today';
import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';
import { Icon } from '@/shared/ui/icon';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { GroupTitle, Tile } from '@/shared/ui/tile';

import { COVER, PAPER } from '../constants';
import { getFacts } from '../facts';
import { getWritten, type Written } from '../pages';

/** Goes back to the open diary, at that day. */
export const openDay = (day: string) => router.dismissTo({ pathname: '/diary', params: { day } });

/** A stroke of a pen, for a day with something written. */
const Stroke = ({ color, width = 14 }: { color: string; width?: number }) => (
  <Svg aria-hidden width={width} height={width / 2} viewBox="0 0 14 7">
    <Path d="M1 4Q4 0 7 4T13 3" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

const wordsOf = (page: Written) => page.words.trim().replace(/\s+/g, ' ') || 'A photo';

export function DaysScreen({ day }: { day?: string }) {
  const today = useToday();
  const [chosen, setChosen] = useState(day && day <= today ? day : today);
  const [month, setMonth] = useState(addMonths(chosen, 0));
  return (
    <TaskScreen
      room="hall"
      title="Pick a day"
      action={{ label: 'Find', onPress: () => router.push('/diary-find') }}
    >
      {/* A query only runs again when the data changes, so each month is a new one. */}
      <Month
        key={month}
        month={month}
        today={today}
        chosen={chosen}
        onChoose={setChosen}
        onMove={setMonth}
      />
    </TaskScreen>
  );
}

type MonthProps = {
  month: string;
  today: string;
  chosen: string;
  onChoose: (day: string) => void;
  onMove: (month: string) => void;
};

function Month({ month, today, chosen, onChoose, onMove }: MonthProps) {
  const { accent } = useRoom();
  const next = addMonths(month, 1);
  const last = addDays(next, -1);
  const written = useQuery((d) => getWritten(d, month, last));
  const blanks = weekdayOf(month);
  const rows = Math.ceil((blanks + dayOfMonth(last)) / 7);
  const others = written.filter((w) => w.day !== chosen);
  const arrow = (icon: 'back' | 'forward', label: string, to: string, off = false) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off }}
      disabled={off}
      onPress={() => onMove(to)}
      className={`h-12 w-12 items-center justify-center active:opacity-60 ${off ? 'opacity-25' : ''}`}
    >
      <Icon name={icon} size={22} />
    </Pressable>
  );
  return (
    <>
      <View className="-mt-2 flex-row items-center">
        {arrow('back', 'The month before', addMonths(month, -1))}
        <Text
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
          className="flex-1 text-center font-display text-heading text-foreground"
        >
          {formatMonth(month)}
        </Text>
        {arrow('forward', 'The month after', next, next > today)}
      </View>
      <View>
        <View aria-hidden className="flex-row">
          {WEEKDAYS.map((name) => (
            <Text key={name} className="flex-1 text-center text-meta text-muted">
              {name[0]}
            </Text>
          ))}
        </View>
        {Array.from({ length: rows }, (_, row) => (
          <View key={row} className="flex-row">
            {WEEKDAYS.map((name, i) => {
              const date = addDays(month, row * 7 + i - blanks);
              if (date < month || date > last)
                return <View key={name} className="h-[52px] flex-1" />;
              const on = date === chosen;
              const has = written.some((w) => w.day === date);
              const off = date > today;
              return (
                <Pressable
                  key={name}
                  accessibilityRole="button"
                  accessibilityLabel={`${formatDay(date)}${has ? ', something is written' : ''}`}
                  accessibilityState={{ selected: on, disabled: off }}
                  disabled={off}
                  onPress={() => onChoose(date)}
                  className={`h-[52px] flex-1 items-center justify-center active:opacity-60 ${off ? 'opacity-30' : ''}`}
                >
                  <View
                    style={{
                      backgroundColor: on ? accent : 'transparent',
                      borderColor: on ? colors.foreground : 'transparent',
                    }}
                    className="h-[48px] w-[44px] items-center justify-center gap-0.5 rounded-b-lg rounded-t-[22px] border-2"
                  >
                    <Text
                      maxFontSizeMultiplier={1.3}
                      className={`text-body text-foreground ${has ? 'font-semibold' : 'font-regular'}`}
                    >
                      {dayOfMonth(date)}
                    </Text>
                    <Stroke color={has ? COVER : 'transparent'} />
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <View className="flex-row items-center justify-center gap-2">
        <Stroke color={COVER} width={18} />
        <Text className="text-meta text-muted">Something is written</Text>
      </View>
      {chosen >= month && chosen <= last && (
        <Preview
          key={chosen}
          day={chosen}
          today={today}
          page={written.find((w) => w.day === chosen)}
        />
      )}
      {others.length > 0 && <GroupTitle label={`Written in ${formatMonth(month).split(' ')[0]}`} />}
      {others.map((w) => (
        <Tile
          key={w.day}
          accessibilityLabel={`${formatDay(w.day)}, ${wordsOf(w)}`}
          onPress={() => openDay(w.day)}
          className="flex-row items-center gap-3 py-2 pl-2.5 pr-3.5"
        >
          <View
            aria-hidden
            className="h-[50px] w-[44px] items-center justify-center rounded-b-lg rounded-t-[22px] bg-background pt-1"
          >
            <Text maxFontSizeMultiplier={1.2} className="font-display text-title text-foreground">
              {dayOfMonth(w.day)}
            </Text>
          </View>
          <Text numberOfLines={2} className="flex-1 text-body text-foreground">
            {wordsOf(w)}
          </Text>
        </Tile>
      ))}
    </>
  );
}

type PreviewProps = { day: string; today: string; page?: Written };

/** The chosen day at a glance. Tapping it opens the page. */
function Preview({ day, today, page }: PreviewProps) {
  const facts = useQuery((d) => getFacts(d, day, day, today));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Opens its page"
      onPress={() => openDay(day)}
      style={{ backgroundColor: COVER }}
      className="rounded-l-lg rounded-r-2xl border-[2.5px] border-foreground pl-2 active:opacity-80"
    >
      <View
        className="flex-row items-center gap-2 rounded-r-[13px] px-3.5 py-3"
        style={{ backgroundColor: PAPER }}
      >
        <View className="flex-1 gap-0.5">
          <Text className="font-display text-title text-foreground">
            {WEEKDAYS[weekdayOf(day)]}, {formatDay(day)}
          </Text>
          <Text numberOfLines={3} className="text-body text-foreground">
            {page ? wordsOf(page) : 'Nothing is written.'}
          </Text>
          {facts.length > 0 && (
            <Text numberOfLines={2} className="text-sub text-muted">
              {facts.map((f) => f.what).join('. ')}
            </Text>
          )}
        </View>
        <Icon name="forward" size={20} />
      </View>
    </Pressable>
  );
}
