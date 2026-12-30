import { Pressable } from 'react-native';

import { useQuietColor, useRoom } from '@/shared/theme/room';

import { Icon } from './icon';
import { Text } from './text';

type Props = {
  label: string;
  on: boolean;
  onPress: () => void;
  /** `radio` for one of a few, `checkbox` for any number. */
  role: 'radio' | 'checkbox';
  /** Taller, and shares its row equally with the others. */
  wide?: boolean;
  accessibilityLabel?: string;
};

/** A choice. Chosen ones take the room's colour and a tick. */
export function Chip({ label, on, onPress, role, wide, accessibilityLabel }: Props) {
  const { accent } = useRoom();
  const quiet = useQuietColor();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={{ backgroundColor: on ? accent : quiet }}
      className={`flex-row items-center justify-center gap-1.5 rounded-[13px] active:opacity-70 ${
        wide ? 'min-h-[52px] flex-1 px-1' : 'min-h-11 px-3.5'
      }`}
    >
      {on && <Icon name="check" size={17} strong />}
      <Text
        className={`shrink text-center text-body text-foreground ${on ? 'font-semibold' : 'font-medium'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
