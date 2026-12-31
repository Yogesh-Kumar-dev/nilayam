import { View } from 'react-native';

import { dayOfMonth, formatDay } from '@/shared/lib/dates';

import { Text } from './text';

/** A date in a small white doorway. */
export const DayDoor = ({ day }: { day: string }) => (
  <View
    aria-hidden
    className="h-16 w-[54px] items-center justify-center rounded-b-lg rounded-t-[27px] bg-background pt-2"
  >
    <Text maxFontSizeMultiplier={1.2} className="text-fine text-muted">
      {formatDay(day).split(' ')[1].slice(0, 3)}
    </Text>
    <Text
      maxFontSizeMultiplier={1.2}
      className="font-display text-[20px] leading-6 text-foreground"
    >
      {dayOfMonth(day)}
    </Text>
  </View>
);
