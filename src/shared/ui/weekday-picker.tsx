import { Pressable, View } from 'react-native';

import { countDays, hasDay, toggleDay, WEEKDAYS } from '@/shared/lib/dates';
import { useQuietColor, useRoom } from '@/shared/theme/room';

import { Text } from './text';

type Props = { label: string; value: number; onChange: (mask: number) => void };

/** Seven day buttons. The last day left on can't be turned off. */
export function WeekdayPicker({ label, value, onChange }: Props) {
  const { accent } = useRoom();
  const quiet = useQuietColor();
  const only = countDays(value) === 1;
  return (
    <View className="flex-row gap-1.5">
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
            style={{ backgroundColor: on ? accent : quiet }}
            className={`h-12 flex-1 items-center justify-center rounded-b-lg rounded-t-3xl pt-1 active:opacity-70 ${
              on ? '' : 'opacity-60'
            }`}
          >
            <Text className={`text-body text-foreground ${on ? 'font-semibold' : 'font-medium'}`}>
              {name[0]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
