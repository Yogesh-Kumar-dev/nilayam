import { AndroidHaptics, performAndroidHapticsAsync } from 'expo-haptics';
import { Platform } from 'react-native';

/** Follows the phone's own setting for touch feedback, so it needs none here. */
const feel = (kind: AndroidHaptics) => {
  if (Platform.OS === 'android') performAndroidHapticsAsync(kind).catch(() => {});
};

/** Something was done, such as a medicine taken. */
export const feelDone = () => feel(AndroidHaptics.Confirm);
/** Something light, such as a card let go. */
export const feelTap = () => feel(AndroidHaptics.Virtual_Key);
