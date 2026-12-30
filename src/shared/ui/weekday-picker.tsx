import { Pressable, Text, View } from 'react-native';

import { countDays, hasDay, toggleDay, WEEKDAYS } from '@/shared/lib/dates';

type Props = { label: string; value: number; onChange: (mask: number) => void };

/** Seven day buttons. The last day left on can't be turned off. */
export function WeekdayPicker({ label, value, onChange }: Props) {
  const only = countDays(value) === 1;
  return (
    <View className="flex-row justify-between">
      {WEEKDAYS.map((name, weekday) => {
        const on = hasDay(value, weekday);
        return (
          <Pressable
            key={name}
            accessibilityRole="checkbox"
            accessibilityLabel={`${label} on ${name}`}
            disabled={on && only}
            accessibilityState={{ checked: on, disabled: on && only }}
            hitSlop={3}
            onPress={() => onChange(toggleDay(value, weekday))}
            className={`h-10 w-10 items-center justify-center rounded-full border active:opacity-80 ${
              on ? 'border-foreground bg-foreground' : 'border-outline'
            }`}
          >
            <Text className={`text-body font-semibold ${on ? 'text-background' : 'text-foreground'}`}>
              {name[0]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
