import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useQuery } from '@/shared/db/use-query';
import { formatSpan } from '@/shared/lib/dates';
import { Field } from '@/shared/ui/form';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';

import { AccessNeeded, Unsupported } from '../components/access';
import { AppIcon } from '../components/app-icon';
import { getLimits } from '../limits';
import { useScreenTime } from '../use-screen-time';

/** Every app without a limit. The ones used most this week come first. */
export function ChooseAppScreen() {
  const insets = useSafeAreaInsets();
  const time = useScreenTime();
  const limits = useQuery(getLimits);
  const [search, setSearch] = useState('');

  const apps = useMemo(() => {
    if (time.status !== 'ready') return [];
    const week = new Map<string, number>();
    for (const day of time.days)
      for (const { app, ms } of day.apps) week.set(app, (week.get(app) ?? 0) + ms);
    return time.apps
      .filter(({ app }) => !limits.some((l) => l.app === app))
      .map((a) => ({ ...a, ms: week.get(a.app) ?? 0 }))
      .sort((a, b) => b.ms - a.ms || a.name.localeCompare(b.name));
  }, [time, limits]);
  const wanted = search.trim().toLowerCase();
  const found = wanted ? apps.filter((a) => a.name.toLowerCase().includes(wanted)) : apps;

  if (time.status === 'blocked' || time.status === 'unsupported') {
    return (
      <TaskScreen room="digital" title="Choose an app">
        {time.status === 'blocked' ? <AccessNeeded /> : <Unsupported />}
      </TaskScreen>
    );
  }
  return (
    <TaskScreen room="digital" title="Choose an app" scroll={false}>
      <View className="px-4 pb-1 pt-[18px]">
        <Field label="Find an app" value={search} onChange={setSearch} placeholder="Its name" />
      </View>
      <FlatList
        data={found}
        keyExtractor={({ app }) => app}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item: { app, name, ms } }) => (
          <Tile
            onPress={() => router.replace({ pathname: '/limit', params: { app, name } })}
            className="flex-row items-center gap-3 py-2 pl-2.5 pr-3.5"
          >
            <AppIcon app={app} name={name} />
            <Lines
              title={name}
              lines={[ms > 0 ? `${formatSpan(ms)} in the last 7 days` : 'Not used in the last 7 days']}
            />
          </Tile>
        )}
        ListEmptyComponent={
          time.status === 'ready' ? (
            <Text className="px-6 pt-10 text-center text-body text-muted">
              {wanted ? 'No app with that name, or it already has a limit.' : 'Every app has a limit.'}
            </Text>
          ) : undefined
        }
        contentContainerClassName="gap-2.5 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      />
    </TaskScreen>
  );
}
