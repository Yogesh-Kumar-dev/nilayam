import { Pressable, View } from 'react-native';

import { formatRupees } from '@/shared/lib/money';
import { useRoom } from '@/shared/theme/room';
import { IconDoor } from '@/shared/ui/icon-door';
import { Text } from '@/shared/ui/text';

import type { MoneyKind } from '../constants';
import { kinds } from '../kinds';

type Props = {
  items: readonly { kind: MoneyKind; amount: number }[];
  onPress: (kind: MoneyKind) => void;
};

const IN_A_ROW = 4;

/** What the money was for, as doors with the largest first. Behind each is a list. */
export function KindDoors({ items, onPress }: Props) {
  const { tint } = useRoom();
  const rows = Array.from({ length: Math.ceil(items.length / IN_A_ROW) }, (_, i) =>
    items.slice(i * IN_A_ROW, (i + 1) * IN_A_ROW),
  );
  return (
    <View className="gap-2">
      {rows.map((row) => (
        <View key={row[0].kind} className="flex-row gap-2">
          {row.map(({ kind, amount }) => {
            const { label, icon, color } = kinds[kind];
            return (
              <Pressable
                key={kind}
                accessibilityRole="button"
                accessibilityLabel={`${label}, ${formatRupees(amount)}`}
                accessibilityHint="Lists what it was"
                onPress={() => onPress(kind)}
                className="flex-1 items-center gap-1 rounded-b-xl rounded-t-[42px] px-1 pb-3 pt-3.5 active:opacity-60"
                style={{ backgroundColor: tint }}
              >
                <IconDoor icon={icon} color={color} size={38} />
                <Text maxFontSizeMultiplier={1.2} className="text-center text-sub text-foreground">
                  {label}
                </Text>
                <Text
                  maxFontSizeMultiplier={1.2}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  className="font-semibold text-body text-foreground"
                >
                  {formatRupees(Math.round(amount / 100) * 100)}
                </Text>
              </Pressable>
            );
          })}
          {Array.from({ length: IN_A_ROW - row.length }, (_, i) => (
            <View key={i} className="flex-1" />
          ))}
        </View>
      ))}
    </View>
  );
}
