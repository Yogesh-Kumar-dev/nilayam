import { Tabs } from 'expo-router/js-tabs';

import { colors } from '@/shared/theme/colors';
import { Icon } from '@/shared/ui/icon';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.line },
        tabBarActiveTintColor: colors.foreground,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Week', tabBarIcon: ({ color }) => <Icon name="week" color={String(color)} /> }}
      />
      <Tabs.Screen
        name="meals"
        options={{ title: 'Meals', tabBarIcon: ({ color }) => <Icon name="meals" color={String(color)} /> }}
      />
    </Tabs>
  );
}
