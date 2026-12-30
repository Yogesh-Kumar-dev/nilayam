import { Pressable, Text, View } from 'react-native';

import { colors } from '@/shared/theme/colors';

import { Icon } from './icon';

type Props = { label: string; detail?: string; last?: boolean; onPress: () => void };

export function LinkRow({ label, detail, last, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`h-14 flex-row items-center justify-between border-t border-line px-4 active:opacity-60 ${
        last ? 'border-b' : ''
      }`}
    >
      <Text className="text-body text-foreground">{label}</Text>
      <View className="flex-row items-center gap-1.5">
        {detail && <Text className="text-body text-muted">{detail}</Text>}
        <Icon name="forward" size={18} color={colors.muted} />
      </View>
    </Pressable>
  );
}
