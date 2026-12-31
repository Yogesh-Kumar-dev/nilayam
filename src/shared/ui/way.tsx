import { Pressable } from 'react-native';

import { useRoom } from '@/shared/theme/room';

import { Icon, type IconName } from './icon';
import { Text } from './text';

type WayProps = {
  icon: IconName;
  label: string;
  disabled?: boolean;
  /** For one of a few. Left out for a plain button. */
  on?: boolean;
  onPress: () => void;
};

/** One way to do something, beside the others. */
export function Way({ icon, label, disabled, on, onPress }: WayProps) {
  const { accent, tint } = useRoom();
  return (
    <Pressable
      accessibilityRole={on === undefined ? 'button' : 'radio'}
      accessibilityState={on === undefined ? { disabled } : { checked: on }}
      disabled={disabled}
      onPress={onPress}
      style={{ backgroundColor: on ? accent : tint }}
      className={`min-h-[84px] flex-1 items-center justify-center gap-1.5 rounded-[18px] px-1 active:opacity-70 ${disabled ? 'opacity-50' : ''}`}
    >
      <Icon name={icon} size={27} />
      <Text className="text-center font-semibold text-sub text-foreground">{label}</Text>
    </Pressable>
  );
}
