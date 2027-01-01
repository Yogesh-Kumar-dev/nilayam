import '../global.css';

import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { LimitSync } from '@/features/digital/limit-sync';
import { VaultLock } from '@/features/digital/vault-lock';
import { PastKeeper } from '@/features/meals/past-keeper';
import { ReminderSync } from '@/features/reminders/reminder-sync';
import { DbProvider } from '@/shared/db/provider';
import { colors } from '@/shared/theme/colors';
import { fonts } from '@/shared/theme/fonts';

SplashScreen.preventAutoHideAsync();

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
        >
          {/* Sliding in would show the rest of the app, even over a locked screen. */}
          <Stack.Screen name="alarm" options={{ animation: 'none' }} />
        </Stack>
        <PastKeeper />
        <ReminderSync />
        <LimitSync />
        <VaultLock />
      </DbProvider>
    </GestureHandlerRootView>
  );
}
