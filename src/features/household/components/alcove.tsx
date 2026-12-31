import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { useRoom } from '@/shared/theme/room';
import { Text } from '@/shared/ui/text';

import { Picture } from './picture';

type Props = {
  thing: { picture: string | null; name: string };
  line?: string;
  alert?: boolean;
  /** For three to a row. */
  small?: boolean;
  onPress: () => void;
};

/** A thing standing in an arch in the wall. */
export function Alcove({ thing, line, alert, small, onPress }: Props) {
  const { tint } = useRoom();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={line ? `${thing.name}, ${line}` : thing.name}
      onPress={onPress}
      className="flex-1 active:opacity-70"
    >
      <View
        className={`items-center justify-end ${small ? 'h-[92px] pb-2.5' : 'h-[128px] pb-3.5'}`}
        style={{
          backgroundColor: tint,
          borderTopLeftRadius: small ? 58 : 86,
          borderTopRightRadius: small ? 58 : 86,
          borderBottomLeftRadius: 14,
          borderBottomRightRadius: 14,
        }}
      >
        <Picture thing={thing} width={small ? 74 : 104} />
      </View>
      <Text
        className={`px-1 pt-1.5 font-semibold text-foreground ${small ? 'text-center text-sub' : 'text-title'}`}
      >
        {thing.name}
      </Text>
      {line && (
        <Text className={`px-1 text-sub ${alert ? 'font-semibold text-alert' : 'text-muted'}`}>
          {line}
        </Text>
      )}
    </Pressable>
  );
}

/** Children in even columns, the last row filled up with space. */
export function Columns({ count, children }: { count: number; children: ReactNode[] }) {
  return (
    <View className="gap-4 pt-1.5">
      {Array.from({ length: Math.ceil(children.length / count) }, (_, row) => (
        <View key={row} className={`flex-row ${count > 2 ? 'gap-2.5' : 'gap-3.5'}`}>
          {Array.from({ length: count }, (_, i) => (
            <View key={i} className="flex-1">
              {children[row * count + i]}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
