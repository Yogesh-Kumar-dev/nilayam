import type { ReactNode } from 'react';
import { Pressable } from 'react-native';

import { formatRupees } from '@/shared/lib/money';
import { IconDoor } from '@/shared/ui/icon-door';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';

import type { MoneyKind } from '../constants';
import { lookOf } from '../kinds';

type Props = {
  kind: MoneyKind;
  name: string;
  line: string;
  amount: number;
  /** Instead of the amount, such as a button. */
  side?: ReactNode;
  quiet?: boolean;
  onPress?: () => void;
};

/** One payment in a list. */
export function Payment({ kind, name, line, amount, side, quiet, onPress }: Props) {
  const words = (
    <>
      <IconDoor {...lookOf(kind, name)} size={44} />
      <Lines title={name} lines={[line]} quiet={quiet} />
    </>
  );
  // A button inside a button can't be reached by a screen reader.
  if (side && onPress) {
    return (
      <Tile className="flex-row items-center gap-3 py-2.5 pl-2.5 pr-3.5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${name}, ${line}`}
          onPress={onPress}
          className="flex-1 flex-row items-center gap-3 active:opacity-60"
        >
          {words}
        </Pressable>
        {side}
      </Tile>
    );
  }
  return (
    <Tile onPress={onPress} className="flex-row items-center gap-3 py-2.5 pl-2.5 pr-3.5">
      {words}
      {side ?? (
        <Text className="font-semibold text-title text-foreground">{formatRupees(amount)}</Text>
      )}
    </Tile>
  );
}
