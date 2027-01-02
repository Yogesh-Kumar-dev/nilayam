import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

import type { SyncDb } from '@/shared/db/types';
import { useQuery } from '@/shared/db/use-query';
import { addDays, formatDayFrom } from '@/shared/lib/dates';
import { useRoom } from '@/shared/theme/room';
import { Sheet } from '@/shared/ui/sheet';
import { Text } from '@/shared/ui/text';

import { formatCount, type DayRead } from '../readings';

type CountsProps = {
  today: string;
  count: number;
  total: number;
  /** The days there were any, latest first. */
  getDays: (db: SyncDb, most: number) => DayRead[];
};

/** How often, today and in all. Only to look at: nothing here changes it. */
export function Counts({ today, count, total, getDays }: CountsProps) {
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
        {open && <Days today={today} getDays={getDays} />}
      </Sheet>
    </>
  );
}

const DAYS_SHOWN = 30;

function Days({ today, getDays }: Pick<CountsProps, 'today' | 'getDays'>) {
  const { height } = useWindowDimensions();
  const days = useQuery((d) => getDays(d, DAYS_SHOWN));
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
          The latest {DAYS_SHOWN} days
        </Text>
      )}
    </ScrollView>
  );
}
