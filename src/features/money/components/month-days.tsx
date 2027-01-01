import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { dayOfMonth, formatDay, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { formatRupees, formatShort } from '@/shared/lib/money';
import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';
import { Text } from '@/shared/ui/text';

import type { Summary } from '../money';

type Props = { summary: Summary; today: string };

/**
 * The month as a calendar of doors: what each day cost, and what is left for the ones to
 * come. Tapping a day that has been says what it was.
 */
export function MonthDays({ summary, today }: Props) {
  const { accent } = useRoom();
  const [open, setOpen] = useState<string | null>(null);
  const { everyday, left, perDay } = summary;
  const { days, daily } = everyday;
  const fixedDays = new Set(summary.fixed.days);
  // Whole tens, as it is above.
  const toSpend = Math.floor(perDay / 1000) * 1000;
  const blanks = weekdayOf(days[0].day);
  const rows = Math.ceil((blanks + days.length) / 7);
  const chosen = days.find((d) => d.day === open);

  return (
    <View className="gap-2.5">
      <View className="gap-1.5">
        <View aria-hidden className="flex-row gap-1.5">
          {WEEKDAYS.map((w) => (
            <Text key={w} className="flex-1 text-center text-fine text-muted">
              {w[0]}
            </Text>
          ))}
        </View>
        {Array.from({ length: rows }, (_, row) => (
          <View key={row} className="flex-row gap-1.5">
            {Array.from({ length: 7 }, (_, column) => {
              const found = days[row * 7 + column - blanks];
              if (!found) return <View key={column} className="flex-1" />;
              const { day, amount } = found;
              const been = day <= today;
              const above = been && amount > daily;
              const color = been
                ? above
                  ? colors.over
                  : amount > 0
                    ? accent
                    : colors.background
                : left > 0
                  ? colors.lit
                  : colors.background;
              const fixed = fixedDays.has(day);
              return (
                <Pressable
                  key={column}
                  accessibilityRole="button"
                  accessibilityLabel={[
                    formatDay(day),
                    been
                      ? `${formatRupees(amount)} spent${above ? ', above an even day' : ''}`
                      : `about ${formatRupees(toSpend)} to spend`,
                    fixed && 'a fixed bill',
                  ]
                    .filter(Boolean)
                    .join(', ')}
                  accessibilityState={{ selected: day === open, disabled: !been }}
                  disabled={!been}
                  onPress={() => setOpen(day === open ? null : day)}
                  className="h-14 flex-1 items-center justify-end rounded-b-[5px] pb-1.5 active:opacity-60"
                  style={{
                    backgroundColor: color,
                    borderWidth: day === today || day === open ? 3 : 1.5,
                    borderColor: been || left > 0 ? colors.foreground : colors.faint,
                    borderTopLeftRadius: 21,
                    borderTopRightRadius: 21,
                  }}
                >
                  {fixed && (
                    <View className="absolute top-1 h-1.5 w-1.5 rounded-full bg-foreground" />
                  )}
                  <Text
                    maxFontSizeMultiplier={1.1}
                    className="font-semibold text-body leading-[19px] text-foreground"
                  >
                    {dayOfMonth(day)}
                  </Text>
                  <Text
                    maxFontSizeMultiplier={1}
                    numberOfLines={1}
                    className="text-[11px] leading-[14px] text-foreground"
                  >
                    {formatShort(been ? amount : toSpend)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      {chosen ? (
        <View accessibilityLiveRegion="polite">
          <Text className="font-semibold text-body text-foreground">{formatDay(chosen.day)}</Text>
          {chosen.items.map((item) => (
            <View key={item.key} className="flex-row justify-between gap-3">
              <Text className="flex-1 text-body text-foreground">{item.name}</Text>
              <Text className="text-body text-foreground">{formatRupees(item.amount)}</Text>
            </View>
          ))}
          {chosen.items.length === 0 && (
            <Text className="text-body text-muted">Nothing spent, apart from any regulars</Text>
          )}
        </View>
      ) : (
        <View aria-hidden className="flex-row flex-wrap gap-x-3.5 gap-y-1">
          <Key color={accent}>Within {formatRupees(Math.floor(daily / 100) * 100)} a day</Key>
          <Key color={colors.over}>Above it</Key>
          {left > 0 && <Key color={colors.lit}>To spend</Key>}
          {fixedDays.size > 0 && <Key dot>Fixed bill</Key>}
        </View>
      )}
    </View>
  );
}

const Key = ({ color, dot, children }: { color?: string; dot?: boolean; children: ReactNode }) => (
  <View className="flex-row items-center gap-1.5">
    {dot ? (
      <View className="h-1.5 w-1.5 rounded-full bg-foreground" />
    ) : (
      <View
        className="h-3 w-3 rounded border-[1.5px] border-foreground"
        style={{ backgroundColor: color }}
      />
    )}
    <Text className="text-sub text-foreground">{children}</Text>
  </View>
);
