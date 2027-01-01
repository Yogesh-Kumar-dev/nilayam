import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useQuery } from '@/shared/db/use-query';
import { getCooks } from '@/shared/profile/cook';
import { isNew } from '@/shared/profile/welcome';
import { colors, rooms, type RoomName } from '@/shared/theme/colors';
import { Icon, type IconName } from '@/shared/ui/icon';

/** One entry for each module. A module's own parts are the rooms inside its screen. */
const MODULES: { name: string; title: string; room: RoomName; icon: IconName }[] = [
  { name: 'meals', title: 'Meals', room: 'meals', icon: 'meals' },
  { name: 'health', title: 'Health', room: 'health', icon: 'health' },
  { name: 'household', title: 'Household', room: 'household', icon: 'house' },
  { name: 'digital', title: 'Digital', room: 'digital', icon: 'phone' },
  { name: 'money', title: 'Money', room: 'money', icon: 'rupee' },
];

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const { cooks, waiting } = useQuery((d) => ({ cooks: getCooks(d), waiting: isNew(d) }));
  const shown = MODULES.filter((m) => m.name !== 'meals' || cooks);
  // Five names have to fit side by side, so they shrink before they're cut. 14 is
  // the space around each, and "Household" is 4.8 times as wide as its size.
  const fontSize = Math.min(13, (width / shown.length - 14) / 4.8 / fontScale);
  if (waiting) return <Redirect href="/welcome" />;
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
        tabBarLabelStyle: { fontFamily: 'Figtree_600SemiBold', fontSize, lineHeight: 18 },
        tabBarActiveTintColor: colors.foreground,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      {/* The hall is where you come in. Every room has a door back to it, so it needs no tab. */}
      <Tabs.Screen name="index" options={{ title: 'Hall', href: null }} />
      {MODULES.map(({ name, title, room, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            // Without this its tab would still be there.
            ...(name === 'meals' && !cooks && { href: null }),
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
