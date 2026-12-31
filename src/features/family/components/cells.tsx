import { Children, type ReactNode } from 'react';
import { View } from 'react-native';

import { Text } from '@/shared/ui/text';
import { Tile } from '@/shared/ui/tile';

type Props = {
  label?: string;
  value: string;
  under?: string | null;
  mark?: ReactNode;
  onPress?: () => void;
};

/** A small fact. Several share a row. */
export const Cell = ({ label, value, under, mark, onPress }: Props) => (
  <Tile onPress={onPress} className="flex-1 rounded-2xl px-3 py-2.5">
    {label && <Text className="text-meta text-muted">{label}</Text>}
    <View className="flex-row items-center gap-1.5">
      {mark}
      <Text className="shrink font-semibold text-title text-foreground">{value}</Text>
    </View>
    {under ? <Text className="text-meta text-muted">{under}</Text> : null}
  </Tile>
);

/** Fills rows of two or three, so the last one lines up too. */
export function Cells({ across = 2, children }: { across?: 2 | 3; children: ReactNode }) {
  const all = Children.toArray(children);
  return Array.from({ length: Math.ceil(all.length / across) }, (_, row) => {
    const items = all.slice(row * across, (row + 1) * across);
    return (
      <View key={row} className="flex-row gap-2">
        {items}
        {all.length > across &&
          Array.from({ length: across - items.length }, (_, i) => (
            <View key={i} className="flex-1" />
          ))}
      </View>
    );
  });
}
