import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Icon } from './icon';

type Props = { title: string; action?: { label: string; onPress: () => void } };

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function ScreenHeader({ title, action }: Props) {
  return (
    <View className="h-14 flex-row items-center px-2">
      <View className="w-20 items-start">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={goBack}
          className="h-11 w-11 items-center justify-center active:opacity-60"
        >
          <Icon name="back" />
        </Pressable>
      </View>
      <Text
        accessibilityRole="header"
        className="flex-1 text-center text-title font-semibold text-foreground"
      >
        {title}
      </Text>
      <View className="w-20 items-end">
        {action && (
          <Pressable
            accessibilityRole="button"
            onPress={action.onPress}
            className="h-11 justify-center px-2 active:opacity-60"
          >
            <Text className="text-body font-semibold text-foreground">{action.label}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
