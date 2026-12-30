import { Pressable, Text, type PressableProps } from 'react-native';

type Props = {
  label: string;
  onPress: () => void;
  /** Filled for the main action or a selected choice, outlined otherwise. */
  filled?: boolean;
  /** `small` suits choices and rows. Its touch area is still 44 points tall. */
  size?: 'small' | 'large';
  className?: string;
  disabled?: boolean;
} & Pick<PressableProps, 'accessibilityRole' | 'accessibilityState' | 'accessibilityLabel'>;

export function Pill({ label, onPress, filled = false, size = 'large', className, disabled, ...a11y }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      {...a11y}
      hitSlop={size === 'small' ? { top: 5, bottom: 5 } : undefined}
      onPress={onPress}
      disabled={disabled}
      className={`items-center justify-center rounded-full border px-4 active:opacity-80 ${
        size === 'small' ? 'h-9' : 'h-11'
      } ${filled ? 'border-foreground bg-foreground' : 'border-outline'} ${disabled ? 'opacity-40' : ''} ${className ?? ''}`}
    >
      <Text className={`text-body font-semibold ${filled ? 'text-background' : 'text-foreground'}`}>
        {label}
      </Text>
    </Pressable>
  );
}
