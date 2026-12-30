import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from './icon';

type Props<T extends string> = {
  title: string;
  tabs: readonly { key: T; label: string }[];
  value: T;
  onChange: (tab: T) => void;
  children: ReactNode;
};

/** A module: its name, settings, and tabs for its parts. Lives in the bottom bar. */
export function ModuleScreen<T extends string>({ title, tabs, value, onChange, children }: Props<T>) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="h-14 flex-row items-center justify-between pl-4 pr-1.5">
        <Text accessibilityRole="header" className="text-heading font-semibold text-foreground">
          {title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Settings"
          onPress={() => router.push('/settings')}
          className="h-11 w-11 items-center justify-center active:opacity-60"
        >
          <Icon name="person" size={24} />
        </Pressable>
      </View>
      <View
        accessibilityRole="tablist"
        accessibilityLabel={title}
        className="flex-row border-b border-line"
      >
        {tabs.map(({ key, label }) => {
          const selected = key === value;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => onChange(key)}
              className={`-mb-px h-11 flex-1 items-center justify-center border-b-2 active:opacity-60 ${
                selected ? 'border-foreground' : 'border-transparent'
              }`}
            >
              <Text
                className={`text-body font-semibold ${selected ? 'text-foreground' : 'text-muted'}`}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {children}
    </View>
  );
}
