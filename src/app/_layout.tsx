import '../global.css';

import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { Appearance, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { ReminderSync } from '@/features/reminders/reminder-sync';
import { DbProvider } from '@/shared/db/provider';
import { colors } from '@/shared/theme/colors';
import { fonts } from '@/shared/theme/fonts';

SplashScreen.preventAutoHideAsync();
// The look is light, so the phone's own buttons and dialogs should match it.
if (Platform.OS !== 'web') Appearance.setColorScheme('light');

export default function RootLayout() {
  const [loaded, error] = useFonts(fonts);
  const hideSplash = useCallback(() => {
    SplashScreen.hideAsync();
  }, []);

  // Without the fonts the app still works, in the phone's own lettering.
  if (!loaded && !error) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <DbProvider onSettled={hideSplash}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        />
        <ReminderSync />
      </DbProvider>
    </GestureHandlerRootView>
  );
}
