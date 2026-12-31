import { useState } from 'react';
import { Pressable, View } from 'react-native';

import {
  addDays,
  addMonths,
  dayOfMonth,
  formatDay,
  formatMonth,
  MONTHS,
  WEEKDAYS,
  weekdayOf,
} from '@/shared/lib/dates';
import { useRoom } from '@/shared/theme/room';

import { Icon } from './icon';
import { Sheet } from './sheet';
import { Text } from './text';

type Props = {
  open: boolean;
  title: string;
  value: string;
  min?: string;
  max?: string;
  onSave: (day: string) => void;
  onClose: () => void;
};

/** A month to tap a day in, with arrows. The month at the top opens the years. */
export function DateSheet({ open, title, value, min, max, onSave, onClose }: Props) {
  const { accent } = useRoom();
  const [month, setMonth] = useState(() => addMonths(value, 0));
  const [view, setView] = useState<'days' | 'years' | 'months'>('days');
  const year = Number(month.slice(0, 4));
  const firstYear = year - (year % 12);
  const blanks = weekdayOf(month);
  const next = addMonths(month, 1);
  const count = dayOfMonth(addDays(next, -1));
  const cells = Array.from({ length: Math.ceil((blanks + count) / 7) * 7 }, (_, i) => {
    const day = i - blanks;
    return day >= 0 && day < count ? addDays(month, day) : null;
  });

  const yearCells = Array.from({ length: 12 }, (_, i) => {
    const key = String(firstYear + i);
    return {
      label: key,
      on: firstYear + i === year,
      off:
        (min !== undefined && key < min.slice(0, 4)) ||
        (max !== undefined && key > max.slice(0, 4)),
      press: () => {
        setMonth(addMonths(month, (firstYear + i - year) * 12));
        setView('months');
      },
    };
  });
  const monthCells = MONTHS.map((name, i) => {
    const first = `${month.slice(0, 4)}-${String(i + 1).padStart(2, '0')}-01`;
    return {
      label: name,
      on: first === month,
      off:
        (min !== undefined && first.slice(0, 7) < min.slice(0, 7)) ||
        (max !== undefined && first.slice(0, 7) > max.slice(0, 7)),
      press: () => {
        setMonth(first);
        setView('days');
      },
    };
  });
  const grid = (items: typeof yearCells) => (
    <View className="flex-row flex-wrap pt-2">
      {items.map(({ label, on, off, press }) => (
        <Pressable
          key={label}
          accessibilityRole="button"
          accessibilityState={{ selected: on, disabled: off }}
          disabled={off}
          onPress={press}
          className={`h-[62px] w-1/3 p-1 active:opacity-60 ${off ? 'opacity-30' : ''}`}
        >
          <View
            style={on ? { backgroundColor: accent } : undefined}
            className="flex-1 items-center justify-center rounded-2xl"
          >
            <Text
              className={`text-[15px] text-foreground ${on ? 'font-semibold' : 'font-regular'}`}
            >
              {label}
            </Text>
          </View>
        </Pressable>
      ))}
    </View>
  );

  const step = (label: string, months: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => setMonth(addMonths(month, months))}
      className="h-11 w-11 items-center justify-center active:opacity-60"
    >
      <Icon name={months < 0 ? 'back' : 'forward'} size={22} />
    </Pressable>
  );

  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <View>
        <View className="flex-row items-center justify-between">
          {view === 'years'
            ? step('Earlier years', -144)
            : view === 'months'
              ? step('Previous year', -12)
              : step('Previous month', -1)}
          <Pressable
            accessibilityRole="button"
            accessibilityHint={view === 'years' ? 'Goes back to the days' : 'Chooses another year'}
            onPress={() => setView(view === 'years' ? 'days' : 'years')}
            className="min-h-11 flex-row items-center gap-1 px-2 active:opacity-60"
          >
            <Text
              accessibilityLiveRegion="polite"
              className="font-semibold text-title text-foreground"
            >
              {view === 'years'
                ? `${firstYear} to ${firstYear + 11}`
                : view === 'months'
                  ? year
                  : formatMonth(month)}
            </Text>
            <View className={view === 'years' ? '-rotate-90' : 'rotate-90'}>
              <Icon name="forward" size={18} />
            </View>
          </Pressable>
          {view === 'years'
            ? step('Later years', 144)
            : view === 'months'
              ? step('Next year', 12)
              : step('Next month', 1)}
        </View>
        {view === 'years' ? (
          grid(yearCells)
        ) : view === 'months' ? (
          grid(monthCells)
        ) : (
          <>
            <View aria-hidden className="flex-row py-1">
              {WEEKDAYS.map((name) => (
                <Text key={name} className="flex-1 text-center text-meta text-muted">
                  {name[0]}
                </Text>
              ))}
            </View>
            {Array.from({ length: cells.length / 7 }, (_, row) => (
              <View key={row} className="flex-row">
                {cells.slice(row * 7, row * 7 + 7).map((day, i) => {
                  if (!day) return <View key={i} className="h-11 flex-1" />;
                  const off = (min !== undefined && day < min) || (max !== undefined && day > max);
                  const on = day === value;
                  return (
                    <Pressable
                      key={i}
                      accessibilityRole="button"
                      accessibilityLabel={formatDay(day)}
                      accessibilityState={{ selected: on, disabled: off }}
                      disabled={off}
                      onPress={() => onSave(day)}
                      className="h-11 flex-1 items-center justify-center active:opacity-60"
                    >
                      <View
                        style={on ? { backgroundColor: accent } : undefined}
                        className={`h-10 w-10 items-center justify-center rounded-b-lg rounded-t-3xl ${
                          off ? 'opacity-30' : ''
                        }`}
                      >
                        <Text
                          className={`text-body text-foreground ${on ? 'font-semibold' : 'font-regular'}`}
                        >
                          {dayOfMonth(day)}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </>
        )}
      </View>
    </Sheet>
  );
}
