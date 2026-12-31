import { Pressable } from 'react-native';

import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';
import { Icon, type IconName } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';

type Props = { label: string; icon: IconName; main?: boolean; onPress: () => void };

/** One of the answers under a swipe card. */
export function DeckButton({ label, icon, main, onPress }: Props) {
  const { tint } = useRoom();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{ backgroundColor: main ? colors.foreground : tint }}
      className="min-h-[66px] flex-1 items-center justify-center gap-0.5 rounded-[18px] active:opacity-70"
    >
      <Icon name={icon} color={main ? colors.background : colors.foreground} />
      <Text className={`font-semibold text-sub ${main ? 'text-background' : 'text-foreground'}`}>
        {label}
      </Text>
    </Pressable>
  );
}
