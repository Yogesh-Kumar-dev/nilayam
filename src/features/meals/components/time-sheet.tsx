import { useState } from 'react';
import { Text, View } from 'react-native';

import { formatTime } from '@/shared/lib/dates';
import { Pill } from '@/shared/ui/pill';
import { Tray } from '@/shared/ui/reacticx/tray';
import { trayPalette } from '@/shared/ui/tray-palette';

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
    <Pill
      key={label}
      label={label}
      size="small"
      filled={on}
      accessibilityLabel={spoken}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      onPress={onPress}
      className="flex-1 px-0"
    />
  );

  return (
    <Tray open={open} onOpenChange={(next) => !next && onClose()} theme="dark" palette={trayPalette}>
      <Tray.Content>
        <View className="gap-3 px-4 pb-4 pt-3">
          <Text
            accessibilityRole="header"
            className="text-center text-title font-semibold text-foreground"
          >
            {name} at {formatTime(time)}
          </Text>
          {[HOURS.slice(0, 6), HOURS.slice(6)].map((row, i) => (
            <View key={i} className="flex-row gap-2">
              {row.map((h) =>
                choice(String(h), h % 12 === hour, () => set(h % 12, minute, half), `${h} o’clock`),
              )}
            </View>
          ))}
          <View className="mt-2 flex-row gap-2">
            {MINUTES.map((m) =>
              choice(`:${String(m).padStart(2, '0')}`, m === minute, () => set(hour, m, half), `${m} minutes past`),
            )}
          </View>
          <View className="mt-2 flex-row gap-2">
            {HALVES.map((p, i) => choice(p, i === half, () => set(hour, minute, i)))}
          </View>
          <Pill label="Save time" filled className="mt-2" onPress={() => onSave(time)} />
        </View>
      </Tray.Content>
    </Tray>
  );
}
