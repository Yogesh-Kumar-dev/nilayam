import { Tabs } from 'expo-router/js-tabs';

import { colors } from '@/shared/theme/colors';
import { Icon } from '@/shared/ui/icon';

/** One entry for each module. A module's own parts are tabs inside its screen. */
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
        options={{ title: 'Meals', tabBarIcon: ({ color }) => <Icon name="meals" color={String(color)} /> }}
      />
      <Tabs.Screen
        name="health"
        options={{ title: 'Health', tabBarIcon: ({ color }) => <Icon name="health" color={String(color)} /> }}
      />
      <Tabs.Screen
        name="reminders"
        options={{ title: 'Reminders', tabBarIcon: ({ color }) => <Icon name="bell" color={String(color)} /> }}
      />
    </Tabs>
  );
}
