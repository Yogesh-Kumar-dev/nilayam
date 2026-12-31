import { Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, rooms, type RoomName } from '@/shared/theme/colors';
import { Icon, type IconName } from '@/shared/ui/icon';

/** One entry for each module. A module's own parts are the rooms inside its screen. */
const MODULES: { name: string; title: string; room: RoomName; icon: IconName }[] = [
  { name: 'index', title: 'Meals', room: 'meals', icon: 'meals' },
  { name: 'health', title: 'Health', room: 'health', icon: 'health' },
  { name: 'household', title: 'Household', room: 'household', icon: 'house' },
  { name: 'digital', title: 'Digital', room: 'digital', icon: 'phone' },
];

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarStyle: {
          height: 78 + bottom,
          paddingTop: 4,
          backgroundColor: colors.background,
          borderTopWidth: 0,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarIconStyle: { width: 52, height: 42 },
        tabBarLabelStyle: { fontFamily: 'Figtree_600SemiBold', fontSize: 13, lineHeight: 18 },
        tabBarActiveTintColor: colors.foreground,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      {MODULES.map(({ name, title, room, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ focused, color }) => (
              <View
                style={{ backgroundColor: focused ? rooms[room].accent : 'transparent' }}
                className="h-[42px] w-[52px] items-center justify-center rounded-b-lg rounded-t-[26px] pt-1"
              >
                <Icon name={icon} color={String(color)} />
              </View>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
