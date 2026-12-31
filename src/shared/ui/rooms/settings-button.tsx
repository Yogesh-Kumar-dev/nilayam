import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { Icon } from '../icon';

/** Only in the hall. */
export const SettingsButton = ({ top }: { top: number }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel="Settings"
    onPress={() => router.push('/settings')}
    className="absolute right-2 h-12 w-12 items-center justify-center active:opacity-60"
    style={{ top }}
  >
    <Icon name="person" size={26} />
  </Pressable>
);
