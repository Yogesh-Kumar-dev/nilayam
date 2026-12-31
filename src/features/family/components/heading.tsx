import { Pressable, View } from 'react-native';

import { Text } from '@/shared/ui/text';

type Props = { label: string; action?: string; onPress?: () => void };

/** The name of a part of someone's page, with what can be done to it. */
export const Heading = ({ label, action, onPress }: Props) => (
  <View className="mt-1.5 min-h-11 flex-row items-center">
    <Text
      accessibilityRole="header"
      className="flex-1 font-semibold text-[18px] leading-6 text-foreground"
    >
      {label}
    </Text>
    {action && (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${action}: ${label}`}
        onPress={onPress}
        className="min-h-11 justify-center px-1.5 active:opacity-60"
      >
        <Text className="font-semibold text-body text-foreground">{action}</Text>
      </Pressable>
    )}
  </View>
);
