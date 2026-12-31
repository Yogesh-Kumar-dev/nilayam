import { Pressable, View } from 'react-native';

import { useQuietColor, useRoom } from '@/shared/theme/room';

import { Icon } from './icon';
import { Text } from './text';

type Props = {
  label: string;
  /** Smaller, below it. The same in another language. */
  under?: string;
  on: boolean;
  onPress: () => void;
  /** `radio` for one of a few, `checkbox` for any number. */
  role: 'radio' | 'checkbox';
  /** Taller, and shares its row equally with the others. */
  wide?: boolean;
  /** Without the tick, where the words need all the room. */
  compact?: boolean;
  accessibilityLabel?: string;
};

/** A choice. Chosen ones take the room's colour and a tick. */
export function Chip({
  label,
  under,
  on,
  onPress,
  role,
  wide,
  compact,
  accessibilityLabel,
}: Props) {
  const { accent } = useRoom();
  const quiet = useQuietColor();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? [label, under].filter(Boolean).join(', ')}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={{ backgroundColor: on ? accent : quiet }}
      className={`flex-row items-center justify-center gap-1.5 rounded-[13px] active:opacity-70 ${
        wide ? 'min-h-[52px] flex-1 px-1' : `min-h-11 px-3.5 ${under ? 'py-1' : ''}`
      }`}
    >
      {on && !compact && <Icon name="check" size={17} strong />}
      <View className="shrink">
        <Text
          className={`shrink text-center text-foreground ${compact ? 'text-sub' : 'text-body'} ${on ? 'font-semibold' : 'font-medium'}`}
        >
          {label}
        </Text>
        {under ? <Text className="text-center text-fine text-foreground">{under}</Text> : null}
      </View>
    </Pressable>
  );
}
