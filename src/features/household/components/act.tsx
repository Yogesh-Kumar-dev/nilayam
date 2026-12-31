import { Pressable } from 'react-native';

import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';
import { Icon, type IconName } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';

type ActProps = { icon: IconName; label: string; main?: boolean; onPress: () => void };

/** A big button at the top of someone's page. Up to four share a row. */
export function Act({ icon, label, main, onPress }: ActProps) {
  const { tint } = useRoom();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[78px] flex-1 items-center justify-center gap-1.5 rounded-[18px] px-1 py-2 active:opacity-70"
      style={{ backgroundColor: main ? colors.foreground : tint }}
    >
      <Icon name={icon} size={25} color={main ? colors.background : colors.foreground} />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.15}
        className={`text-center font-semibold text-sub ${main ? 'text-background' : 'text-foreground'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
