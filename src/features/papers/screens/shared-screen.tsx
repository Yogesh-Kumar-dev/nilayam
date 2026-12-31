import { router } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';
import { ActivityIndicator, Image, View } from 'react-native';

import { getIssues } from '@/features/health/issues';
import { Picture } from '@/features/household/components/picture';
import { getThings } from '@/features/household/things';
import { useQuery } from '@/shared/db/use-query';
import { takeShared, watchShared } from '@/shared/papers/shared-in';
import { toImage, type Picked } from '@/shared/papers/types';
import { colors } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { GroupTitle, Lines, Tile } from '@/shared/ui/tile';

import { useSharedPages } from '../shared-pages';

const problems = {
  password: 'That PDF has its own password. Share a copy without one.',
  failed: 'That couldn’t be read. Nilayam keeps photos and PDFs.',
};

/** A photo or a PDF sent from another app. Asks whose paper it is. */
export function SharedScreen() {
  const { pages } = useSharedPages();
  const [state, setState] = useState<'reading' | 'ready' | keyof typeof problems>('reading');
  const { things, issues } = useQuery((d) => ({
    things: getThings(d),
    issues: getIssues(d).filter((i) => !i.endedOn),
  }));

  const show = useEffectEvent((found: Picked | null) => {
    if (found) useSharedPages.setState({ pages: found.pages });
    // Nothing new, such as after going back, leaves the pages from before.
    if (useSharedPages.getState().pages.length > 0) setState('ready');
    else setState(found?.problem === 'password' ? 'password' : 'failed');
  });
  useEffect(() => {
    void takeShared().then(show);
    return watchShared(() => {
      setState('reading');
      void takeShared().then(show);
    });
  }, []);

  const go = (params: { thing?: string; issue?: string }) =>
    router.replace({ pathname: '/edit-paper', params: { ...params, shared: '1' } });

  return (
    <TaskScreen room="household" title="Keep this paper">
      {state === 'reading' ? (
        <View className="py-10">
          <ActivityIndicator accessibilityLabel="Reading it" color={colors.foreground} />
        </View>
      ) : state !== 'ready' ? (
        <View className="gap-3 py-6">
          <Text className="text-center text-body text-foreground">{problems[state]}</Text>
          <Button label="Close" main onPress={() => router.replace('/')} />
        </View>
      ) : (
        <>
          <View className="flex-row items-center gap-3 px-1">
            <Image
              accessibilityLabel="The first page"
              source={toImage(pages[0].thumb)}
              resizeMode="contain"
              style={{ width: 72, height: 96, borderRadius: 8, backgroundColor: colors.background }}
            />
            <Lines
              title="What is it about?"
              lines={[`${pages.length} ${pages.length === 1 ? 'page' : 'pages'}`]}
            />
          </View>
          {things.length > 0 && <GroupTitle label="Something at home" />}
          {things.map((t) => (
            <Tile key={t.id} onPress={() => go({ thing: String(t.id) })}>
              <Picture thing={t} width={44} />
              <Lines title={t.name} />
              <Icon name="forward" size={18} />
            </Tile>
          ))}
          {issues.length > 0 && <GroupTitle label="A health issue" />}
          {issues.map((i) => (
            <Tile key={i.id} onPress={() => go({ issue: String(i.id) })}>
              <Icon name="health" />
              <Lines title={i.name} />
              <Icon name="forward" size={18} />
            </Tile>
          ))}
          <GroupTitle label="Neither" />
          <Tile onPress={() => go({})}>
            <Icon name="lock" />
            <Lines title="It’s my own" lines={['Kept in your locked room']} />
            <Icon name="forward" size={18} />
          </Tile>
        </>
      )}
    </TaskScreen>
  );
}
