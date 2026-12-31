import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { Icon } from '../icon';
import { Text } from '../text';

/** The way back to the hall, from every room. */
export const HallButton = ({ top, reachable = true }: { top: number; reachable?: boolean }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel="Hall"
    tabIndex={reachable ? 0 : -1}
    onPress={() => router.navigate('/')}
    className="absolute right-1.5 h-[52px] w-[52px] items-center justify-center active:opacity-60"
    style={{ top }}
  >
    <Icon name="hall" size={24} />
    <Text maxFontSizeMultiplier={1.1} className="-mt-0.5 font-semibold text-fine text-foreground">
      Hall
    </Text>
  </Pressable>
);
