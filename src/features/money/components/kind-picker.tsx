import { Pressable, View } from 'react-native';

import { useRoom } from '@/shared/theme/room';
import { IconDoor } from '@/shared/ui/icon-door';
import { Text } from '@/shared/ui/text';

import { MONEY_KINDS, type MoneyKind } from '../constants';
import { kinds } from '../kinds';

type Props = { value: MoneyKind; onChange: (kind: MoneyKind) => void };

/** What it was for, four to a row. */
export function KindPicker({ value, onChange }: Props) {
  const { accent, tint } = useRoom();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="What is it for?" className="gap-2">
      {[0, 4].map((from) => (
        <View key={from} className="flex-row gap-2">
          {MONEY_KINDS.slice(from, from + 4).map((kind) => {
            const on = kind === value;
            const color = on ? accent : tint;
            return (
              <Pressable
                key={kind}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                aria-checked={on}
                onPress={() => onChange(kind)}
                className="flex-1 items-center rounded-b-xl pb-1.5 active:opacity-70"
                style={{
                  backgroundColor: color,
                  borderTopLeftRadius: 40,
                  borderTopRightRadius: 40,
                }}
              >
                <IconDoor icon={kinds[kind].icon} color={color} size={46} />
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.15}
                  className={`text-meta text-foreground ${on ? 'font-semibold' : ''}`}
                >
                  {kinds[kind].label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
