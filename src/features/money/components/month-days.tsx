import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { dayOfMonth, formatDay, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { formatRupees, formatShort } from '@/shared/lib/money';
import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';
import { Sheet } from '@/shared/ui/sheet';
import { Text } from '@/shared/ui/text';

import type { Summary } from '../money';
import { SpentRow } from './spent-row';

type Props = { summary: Summary; today: string };

/**
 * The month as a calendar of doors, darker where a day cost more. It
 * counts everything paid that day, regulars too. Days to come say nothing
 * about money, as nobody knows yet. Tapping a day that has been shows what it was spent on.
 */
export function MonthDays({ summary, today }: Props) {
  const { accent, shades } = useRoom();
  const [open, setOpen] = useState<string | null>(null);
  const { days, fixed: bills } = summary;
  const fixedDays = new Set(bills.days);
  // By rank, or the day of the rent would make every other one look the same.
  const ranked = [...new Set(days.map((d) => d.amount).filter(Boolean))].sort((a, b) => a - b);
  const light = `${accent}80`;
  const colorOf = (amount: number) => {
    if (amount === 0) return colors.background;
    const share = (ranked.indexOf(amount) + 1) / ranked.length;
    return share > 2 / 3 ? shades[0] : share > 1 / 3 ? accent : light;
  };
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
              const fixed = fixedDays.has(day);
              return (
                <Pressable
                  key={column}
                  accessibilityRole="button"
                  accessibilityLabel={[
                    formatDay(day),
                    been && `${formatRupees(amount)} spent`,
                    fixed && 'a fixed bill',
                  ]
                    .filter(Boolean)
                    .join(', ')}
                  accessibilityHint={been ? 'Shows what it was spent on' : undefined}
                  accessibilityState={{ disabled: !been }}
                  disabled={!been}
                  onPress={() => setOpen(day)}
                  className="h-14 flex-1 items-center justify-end rounded-b-[5px] pb-1.5 active:opacity-60"
                  style={{
                    backgroundColor: been ? colorOf(amount) : 'transparent',
                    borderWidth: day === today ? 3 : 1.5,
                    borderColor: been ? colors.foreground : colors.faint,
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
                    {been ? formatShort(amount) : ''}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
        <View aria-hidden className="flex-row flex-wrap gap-x-3.5 gap-y-1">
          <Key color={light}>Spent less</Key>
          <Key color={shades[0]}>Spent more</Key>
          {fixedDays.size > 0 && <Key dot>Fixed bill</Key>}
        </View>
      <Sheet
        open={open !== null}
        onClose={() => setOpen(null)}
        title={chosen ? `${WEEKDAYS[weekdayOf(chosen.day)]}, ${formatDay(chosen.day)}` : ''}
        text={
          chosen && (chosen.amount > 0 ? `${formatRupees(chosen.amount)} spent` : 'Nothing spent')
        }
      >
        {chosen && chosen.items.length > 0 && (
          <ScrollView style={{ maxHeight: 380 }} contentContainerClassName="gap-2.5">
            {chosen.items.map((item) => (
              <SpentRow key={item.key} item={item} onLeave={() => setOpen(null)} />
            ))}
          </ScrollView>
        )}
      </Sheet>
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
