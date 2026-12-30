import '../global.css';

import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { ReminderSync } from '@/features/reminders/reminder-sync';
import { DbProvider } from '@/shared/db/provider';
import { colors } from '@/shared/theme/colors';

SplashScreen.preventAutoHideAsync();
const hideSplash = () => {
  SplashScreen.hideAsync();
};

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <DbProvider onSettled={hideSplash}>
        <StatusBar style="light" />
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
