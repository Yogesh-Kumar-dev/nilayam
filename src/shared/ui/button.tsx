import { Pressable, type PressableProps } from 'react-native';

import { colors } from '@/shared/theme/colors';
import { useQuietColor } from '@/shared/theme/room';

import { Text } from './text';

type Props = {
  label: string;
  onPress: () => void;
  /** The one main action. Others are quiet. */
  main?: boolean;
  size?: 'small' | 'large';
  className?: string;
  disabled?: boolean;
} & Pick<PressableProps, 'accessibilityLabel' | 'accessibilityState'>;

export function Button({ label, onPress, main = false, size = 'large', className = '', disabled, ...a11y }: Props) {
  const quiet = useQuietColor();
  return (
    <Pressable
      accessibilityRole="button"
      {...a11y}
      onPress={onPress}
      disabled={disabled}
      style={{ backgroundColor: main ? colors.foreground : quiet }}
      className={`items-center justify-center active:opacity-70 ${
        size === 'small' ? 'min-h-11 rounded-[13px] px-4' : 'min-h-[54px] rounded-2xl px-5'
      } ${disabled ? 'opacity-40' : ''} ${className}`}
    >
      <Text
        className={`text-center font-semibold ${size === 'small' ? 'text-body' : 'text-title'} ${
          main ? 'text-background' : 'text-foreground'
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
