import { Pressable, View } from 'react-native';

import { addDays, dayOfMonth, WEEKDAYS } from '@/shared/lib/dates';
import { useRoom } from '@/shared/theme/room';
import { Text } from '@/shared/ui/text';

type DayPickerProps = {
  week: string;
  /** Null in a week that is over. */
  today: number | null;
  value: number;
  onChange: (weekday: number) => void;
};

export function DayPicker({ week, today, value, onChange }: DayPickerProps) {
  const { accent, tint } = useRoom();
  return (
    <View accessibilityRole="tablist" className="flex-row gap-[5px]">
      {WEEKDAYS.map((name, i) => {
        const selected = i === value;
        return (
          <Pressable
            key={name}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={`${name}${i === today ? ', today' : ''}`}
            onPress={() => onChange(i)}
            style={{
              backgroundColor: selected ? accent : tint,
              borderColor: i === today ? accent : tint,
            }}
            className="h-[66px] flex-1 items-center justify-center rounded-b-lg rounded-t-[26px] border-2 pt-2 active:opacity-70"
          >
            <Text maxFontSizeMultiplier={1.2} className="font-medium text-fine text-foreground">
              {name.slice(0, 3)}
            </Text>
            <Text
              maxFontSizeMultiplier={1.2}
              className="font-display text-[18px] leading-[22px] text-foreground"
            >
              {dayOfMonth(addDays(week, i))}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
