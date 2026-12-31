import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Locked } from '@/features/digital/components/locked';
import { useVault, withoutLocking } from '@/features/digital/vault';
import { getDue, getThing } from '@/features/household/things';
import { useQuery } from '@/shared/db/use-query';
import { formatDayFrom } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { sendPages } from '@/shared/papers/device';
import { Zoomable } from '@/shared/papers/zoomable';
import { colors, rooms } from '@/shared/theme/colors';
import { RoomContext } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { goBack } from '@/shared/ui/screen-header';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';

import { getPages, getPaper, isOwn } from '../papers';

export function PaperScreen({ id = 0 }: { id?: number }) {
  const open = useVault((s) => s.open);
  const paper = useQuery((d) => getPaper(d, id));
  if (!paper) return <Redirect href="/" />;
  if (isOwn(paper) && !open) {
    return (
      <TaskScreen room="digital" title="Locked">
        <Locked />
      </TaskScreen>
    );
  }
  return <Viewer id={id} />;
}

function Viewer({ id }: { id: number }) {
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { paper, pages, due, thing } = useQuery((d) => {
    const found = getPaper(d, id);
    return {
      paper: found,
      pages: getPages(d, id),
      due: found?.dueId ? getDue(d, found.dueId) : undefined,
      thing: found?.thingId ? getThing(d, found.thingId) : undefined,
    };
  });
  const [at, setAt] = useState(0);
  const [sending, setSending] = useState<'idle' | 'busy' | 'failed'>('idle');
  if (!paper || pages.length === 0) return null;

  const page = Math.min(at, pages.length - 1);
  const ends = due?.endsOn ?? paper.endsOn;
  const room = paper.thingId ? rooms.household : paper.issueId ? rooms.health : rooms.digital;
  const send = async () => {
    setSending('busy');
    try {
      await withoutLocking(() =>
        sendPages(
          paper.name,
          pages.map((p) => p.data),
        ),
      );
      setSending('idle');
    } catch {
      setSending('failed');
    }
  };
  const step = (to: number, label: string, icon: 'back' | 'forward') => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={to < 0 || to >= pages.length}
      onPress={() => setAt(to)}
      className={`h-12 w-12 items-center justify-center active:opacity-60 ${to < 0 || to >= pages.length ? 'opacity-30' : ''}`}
    >
      <Icon name={icon} color={colors.background} />
    </Pressable>
  );

  return (
    <RoomContext value={room}>
      <View className="flex-1 bg-foreground" style={{ paddingTop: insets.top }}>
        <View className="h-16 flex-row items-center px-2 pt-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={goBack}
            className="h-12 w-12 items-center justify-center active:opacity-60"
          >
            <Icon name="back" size={26} color={colors.background} />
          </Pressable>
          <Text
            accessibilityRole="header"
            className="flex-1 text-center font-semibold text-title text-background"
          >
            {paper.name}
          </Text>
          <View className="w-12" />
        </View>
        <Zoomable
          key={page}
          data={pages[page].data}
          label={`${paper.name}, page ${page + 1} of ${pages.length}`}
        />
        <View className="flex-row items-center justify-center gap-2">
          {pages.length > 1 && step(page - 1, 'Previous page', 'back')}
          <Text accessibilityLiveRegion="polite" className="py-3 text-sub text-background">
            {pages.length > 1 ? `Page ${page + 1} of ${pages.length}` : 'Pinch to look closer'}
          </Text>
          {pages.length > 1 && step(page + 1, 'Next page', 'forward')}
        </View>
        <View
          className="gap-2.5 rounded-t-[28px] bg-background px-4 pt-4"
          style={{ paddingBottom: Math.max(insets.bottom + 8, 20) }}
        >
          {(ends || thing) && (
            <Tile
              {...(thing && {
                onPress: () =>
                  router.push({
                    pathname: '/thing',
                    params: { id: String(thing.id) },
                  }),
              })}
            >
              <Lines
                title={
                  ends
                    ? `${ends < today ? 'Ended' : 'Ends'} ${formatDayFrom(ends, today)}`
                    : (thing?.name ?? '')
                }
                lines={[ends && thing ? `${due ? `${due.name} for ` : 'For '}${thing.name}` : null]}
              />
              {thing && <Icon name="forward" size={18} />}
            </Tile>
          )}
          {sending === 'failed' && (
            <Text className="text-center text-sub font-semibold text-alert">
              It couldn’t be sent. Please try again.
            </Text>
          )}
          <View className="flex-row gap-2">
            {sending === 'busy' ? (
              <View className="min-h-[54px] flex-1 items-center justify-center">
                <ActivityIndicator
                  accessibilityLabel="Getting it ready"
                  color={colors.foreground}
                />
              </View>
            ) : (
              <Button label="Send" main onPress={send} className="flex-1" />
            )}
            <Button
              label="Change"
              onPress={() =>
                router.push({
                  pathname: '/edit-paper',
                  params: { id: String(id) },
                })
              }
              className="flex-1"
            />
          </View>
        </View>
      </View>
    </RoomContext>
  );
}
