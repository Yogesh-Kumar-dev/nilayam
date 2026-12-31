import { View } from 'react-native';

import { readDay, sayDay, withSlashes } from '@/shared/lib/typed-date';

import { Field } from './form';
import { Text } from './text';

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  years: readonly [first: number, last: number];
  /** For a day without a year. */
  yearless?: boolean;
};

/** A day that is typed, as a birthday is quicker to type than to find in a calendar. */
export function DayField({ label, value, onChange, years, yearless }: Props) {
  const day = readDay(value, ...years);
  return (
    <View className="gap-1">
      <Field
        label={label}
        value={value}
        onChange={(text) => onChange(withSlashes(text))}
        placeholder={yearless ? 'Day/month' : 'Day/month/year'}
        maxLength={yearless ? 5 : 10}
        number
      />
      <Text accessibilityLiveRegion="polite" className="px-1 text-sub text-muted">
        {day
          ? sayDay(day)
          : yearless
            ? 'Such as 15/08'
            : 'Such as 15/08/1972, or 15/08 without the year'}
      </Text>
    </View>
  );
}
