import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useQuery } from '@/shared/db/use-query';
import { formatDay, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';

import { AccessNeeded, Unsupported } from '../components/access';
import { AppIcon } from '../components/app-icon';
import { getLimits, timeLeft } from '../limits';
import { compare, DAYS_SHOWN, formatSpan, type AppTime, type DayTime } from '../screen-time';
import { useScreenTime } from '../use-screen-time';

const FIRST_APPS = 6;
const CHART_HEIGHT = 94;

export function ScreenTimeTab({ today }: { today: string }) {
  const time = useScreenTime();
  const limits = useQuery(getLimits);
  const [picked, setPicked] = useState(DAYS_SHOWN - 1);
  const [all, setAll] = useState(false);

  if (time.status === 'unsupported') return <Unsupported />;
  if (time.status === 'blocked') return <AccessNeeded />;
  if (time.status !== 'ready') return null;

  const { days, byNowYesterday } = time;
  const { day, total, apps } = days[picked];
  const isToday = day === today;
  const note = isToday
    ? ['today', compare(total, byNowYesterday)].filter(Boolean).join(', ')
    : `on ${WEEKDAYS[weekdayOf(day)]}, ${formatDay(day)}`;
  const shown = all ? apps : apps.slice(0, FIRST_APPS);

  const about = ({ app, ms }: AppTime) => {
    if (!isToday) return null;
    const left = timeLeft(limits.find((l) => l.app === app), ms, weekdayOf(today));
    if (left === null) return 'No limit';
    return left === 0 ? 'Limit reached' : `${formatSpan(left)} left`;
  };

  return (
    <>
      <View accessibilityLiveRegion="polite">
        <Text className="font-display text-[32px] leading-[38px] text-foreground">
          {formatSpan(total)}
        </Text>
        <Text className="text-body text-muted">{note}</Text>
      </View>
      <WeekChart days={days} picked={picked} onPick={setPicked} />
      {apps.length === 0 && (
        <Text className="px-6 py-8 text-center text-body text-muted">
          {isToday ? 'Nothing used yet today.' : 'Your phone has nothing for this day.'}
        </Text>
      )}
      {shown.map((item) => (
        <Tile
          key={item.app}
          accessibilityHint="Sets a daily limit"
          onPress={() =>
            router.push({ pathname: '/limit', params: { app: item.app, name: item.name } })
          }
          className="flex-row items-center gap-3 py-2 pl-2.5 pr-3.5"
        >
          <AppIcon app={item.app} name={item.name} />
          <Lines title={item.name} lines={[about(item)]} />
          <Text className="font-semibold text-body text-foreground">{formatSpan(item.ms)}</Text>
        </Tile>
      ))}
      {apps.length > FIRST_APPS && (
        <Button
          label={all ? 'Show fewer' : `Show all ${apps.length} apps`}
          onPress={() => setAll(!all)}
        />
      )}
    </>
  );
}

type ChartProps = { days: DayTime[]; picked: number; onPick: (index: number) => void };

/** One arch for each day. Tap one to see that day. */
function WeekChart({ days, picked, onPick }: ChartProps) {
  const { accent } = useRoom();
  const most = Math.max(...days.map((d) => d.total), 1);
  return (
    <View accessibilityRole="tablist" accessibilityLabel="The last seven days" className="flex-row gap-2 pb-1">
      {days.map(({ day, total }, i) => {
        const on = i === picked;
        const name = WEEKDAYS[weekdayOf(day)];
        return (
          <Pressable
            key={day}
            accessibilityRole="tab"
            accessibilityLabel={`${name}, ${formatSpan(total)}`}
            accessibilityState={{ selected: on }}
            onPress={() => onPick(i)}
            className="flex-1 items-center justify-end gap-1 active:opacity-70"
            style={{ height: CHART_HEIGHT + 22 }}
          >
            <View
              className="w-full rounded-b-md rounded-t-[22px]"
              style={{
                height: Math.max(8, (total / most) * CHART_HEIGHT),
                backgroundColor: on ? colors.foreground : accent,
              }}
            />
            <Text
              maxFontSizeMultiplier={1.2}
              className={`text-fine ${on ? 'font-semibold text-foreground' : 'text-muted'}`}
            >
              {name[0]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
