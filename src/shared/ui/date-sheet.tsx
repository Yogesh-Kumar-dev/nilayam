import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import {
  addDays,
  addMonths,
  dayOfMonth,
  formatDay,
  formatMonth,
  WEEKDAYS,
  weekdayOf,
} from '@/shared/lib/dates';
import { colors } from '@/shared/theme/colors';

import { Icon } from './icon';
import { Tray } from './reacticx/tray';
import { trayPalette } from './tray-palette';

type Props = {
  open: boolean;
  title: string;
  value: string;
  min?: string;
  max?: string;
  onSave: (day: string) => void;
  onClose: () => void;
};

/** A month to tap a day in, with arrows for months and years. */
export function DateSheet({ open, title, value, min, max, onSave, onClose }: Props) {
  const [month, setMonth] = useState(() => addMonths(value, 0));
  const blanks = weekdayOf(month);
  const next = addMonths(month, 1);
  const count = dayOfMonth(addDays(next, -1));
  const cells = Array.from({ length: Math.ceil((blanks + count) / 7) * 7 }, (_, i) => {
    const day = i - blanks;
    return day >= 0 && day < count ? addDays(month, day) : null;
  });

  const step = (label: string, months: number, icons: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => setMonth(addMonths(month, months))}
      className="h-11 w-11 flex-row items-center justify-center active:opacity-60"
    >
      {Array.from({ length: icons }, (_, i) => (
        <View key={i} className={i > 0 ? '-ml-3' : ''}>
          <Icon name={months < 0 ? 'back' : 'forward'} size={20} color={colors.foreground} />
        </View>
      ))}
    </Pressable>
  );

  return (
    <Tray open={open} onOpenChange={(o) => !o && onClose()} theme="dark" palette={trayPalette}>
      <Tray.Content>
        <View className="px-4 pb-4 pt-3">
          <Text className="text-center text-body text-muted">{title}</Text>
          <View className="flex-row items-center justify-between">
            <View className="flex-row">
              {step('Previous year', -12, 2)}
              {step('Previous month', -1, 1)}
            </View>
            <Text
              accessibilityRole="header"
              accessibilityLiveRegion="polite"
              className="text-title font-semibold text-foreground"
            >
              {formatMonth(month)}
            </Text>
            <View className="flex-row">
              {step('Next month', 1, 1)}
              {step('Next year', 12, 2)}
            </View>
          </View>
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
                      className={`h-10 w-10 items-center justify-center rounded-full ${on ? 'bg-foreground' : ''} ${
                        off ? 'opacity-30' : ''
                      }`}
                    >
                      <Text className={`text-body ${on ? 'font-semibold text-background' : 'text-foreground'}`}>
                        {dayOfMonth(day)}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </Tray.Content>
    </Tray>
  );
}
