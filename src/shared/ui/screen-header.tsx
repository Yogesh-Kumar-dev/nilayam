import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Icon } from './icon';
import { Text } from './text';

export type HeaderAction = { label: string; onPress: () => void; disabled?: boolean };
type Props = { title: string; action?: HeaderAction };

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Back, a title and one action, on a room's wall. */
export function ScreenHeader({ title, action }: Props) {
  return (
    <View className="h-16 flex-row items-center px-2 pt-2">
      <View className="min-w-24 items-start">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={goBack}
          className="h-12 w-12 items-center justify-center active:opacity-60"
        >
          <Icon name="back" size={26} />
        </Pressable>
      </View>
      <Text
        accessibilityRole="header"
        className="flex-1 text-center font-semibold text-title text-foreground"
      >
        {title}
      </Text>
      {/* Grows with the word, so larger text never breaks it in two. */}
      <View className="min-w-24 shrink-0 items-end">
        {action && (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: action.disabled }}
            disabled={action.disabled}
            onPress={action.onPress}
            className={`h-11 justify-center px-2.5 active:opacity-60 ${action.disabled ? 'opacity-40' : ''}`}
          >
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.4}
              className="font-semibold text-body text-foreground"
            >
              {action.label}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
