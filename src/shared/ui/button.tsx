import { Pressable, type PressableProps } from 'react-native';

import { colors } from '@/shared/theme/colors';
import { useQuietColor } from '@/shared/theme/room';

import { Icon, type IconName } from './icon';
import { Text } from './text';

type Props = {
  label: string;
  onPress: () => void;
  /** The one main action. Others are quiet. */
  main?: boolean;
  size?: 'small' | 'large' | 'huge';
  /** On a coloured wall, where a quiet button is see-through white. */
  onWall?: boolean;
  /** Before the words. */
  icon?: IconName;
  className?: string;
  disabled?: boolean;
} & Pick<PressableProps, 'accessibilityLabel' | 'accessibilityState'>;

export function Button({ label, onPress, main = false, size = 'large', onWall, icon, className = '', disabled, ...a11y }: Props) {
  const quiet = useQuietColor();
  return (
    <Pressable
      accessibilityRole="button"
      {...a11y}
      onPress={onPress}
      disabled={disabled}
      style={{ backgroundColor: main ? colors.foreground : onWall ? colors.glass : quiet }}
      className={`items-center justify-center ${icon ? 'flex-row gap-2.5' : ''} active:opacity-70 ${
        size === 'small'
          ? 'min-h-11 rounded-[13px] px-4'
          : size === 'huge'
            ? 'min-h-[62px] rounded-[18px] px-5'
            : 'min-h-[54px] rounded-2xl px-3'
      } ${disabled ? 'opacity-40' : ''} ${className}`}
    >
      {icon && <Icon name={icon} size={20} color={main ? colors.background : colors.foreground} />}
      <Text
        className={`text-center font-semibold ${size === 'small' ? 'text-body' : size === 'huge' ? 'text-[19px] leading-6' : 'text-title'} ${
          main ? 'text-background' : 'text-foreground'
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
