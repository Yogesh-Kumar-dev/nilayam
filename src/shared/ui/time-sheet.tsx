import { useState } from 'react';
import { View } from 'react-native';

import { formatTime } from '@/shared/lib/dates';

import { Button } from './button';
import { Chip } from './chip';
import { Sheet } from './sheet';

type Props = { open: boolean; name: string; value: number; onSave: (v: number) => void; onClose: () => void };

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = [0, 15, 30, 45];
const HALVES = ['am', 'pm'] as const;

/** Picks a time with taps, to the nearest quarter of an hour. */
export function TimeSheet({ open, name, value, onSave, onClose }: Props) {
  const [time, setTime] = useState(value);
  const half = time >= 720 ? 1 : 0;
  const hour = Math.floor(time / 60) % 12;
  const minute = time % 60;
  const set = (h: number, m: number, p: number) => setTime(p * 720 + h * 60 + m);

  const choice = (label: string, on: boolean, onPress: () => void, spoken = label) => (
    <Chip
      key={label}
      label={label}
      on={on}
      role="radio"
      wide
      accessibilityLabel={spoken}
      onPress={onPress}
    />
  );

  return (
    <Sheet open={open} onClose={onClose} title={`${name} at ${formatTime(time)}`}>
      {[HOURS.slice(0, 6), HOURS.slice(6)].map((row, i) => (
        <View key={i} className="flex-row gap-2">
          {row.map((h) =>
            choice(String(h), h % 12 === hour, () => set(h % 12, minute, half), `${h} o’clock`),
          )}
        </View>
      ))}
      <View className="mt-1 flex-row gap-2">
        {MINUTES.map((m) =>
          choice(`:${String(m).padStart(2, '0')}`, m === minute, () => set(hour, m, half), `${m} minutes past`),
        )}
      </View>
      <View className="mb-1 mt-1 flex-row gap-2">
        {HALVES.map((p, i) => choice(p, i === half, () => set(hour, minute, i)))}
      </View>
      <Button label="Save time" main onPress={() => onSave(time)} />
    </Sheet>
  );
}
