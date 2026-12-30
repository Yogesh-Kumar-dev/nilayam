import '../global.css';

import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';

import { DbProvider } from '@/shared/db/provider';
import { colors } from '@/shared/theme/colors';

SplashScreen.preventAutoHideAsync();
const hideSplash = () => {
  SplashScreen.hideAsync();
};

export default function RootLayout() {
  return (
    <DbProvider onSettled={hideSplash}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </DbProvider>
  );
}
