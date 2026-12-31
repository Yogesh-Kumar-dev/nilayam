import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { BlockedNotice } from '@/features/reminders/components/blocked-notice';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatDays, formatSpan } from '@/shared/lib/dates';
import { askForExactTimes } from '@/shared/notifications/device';
import { useNotificationStatus } from '@/shared/notifications/use-status';
import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/empty';
import { Lines, Tile } from '@/shared/ui/tile';
import { Toggle } from '@/shared/ui/toggle';

import { AccessNeeded, AccessNotice, CoverNotice, Unsupported } from '../components/access';
import { AppIcon } from '../components/app-icon';
import { getLimits, setLimitOn } from '../limits';
import { useCanCover } from '../use-can-cover';
import { useScreenTime } from '../use-screen-time';

const add = () => router.push('/choose-app');

export function LimitsTab() {
  const db = useDb();
  const { status: access } = useScreenTime();
  const { status, refresh } = useNotificationStatus();
  const limits = useQuery(getLimits);
  const canCover = useCanCover();

  if (access === 'unsupported') return <Unsupported />;
  if (limits.length === 0) {
    return access === 'blocked' ? (
      <AccessNeeded />
    ) : (
      <Empty
        title="No limits yet"
        text="Choose an app and how long you want to spend in it. Nilayam tells you when the time is up."
        action={{ label: 'Limit an app', onPress: add }}
      />
    );
  }

  const anyOn = limits.some((l) => l.enabled);
  return (
    <>
      {access === 'blocked' && <AccessNotice />}
      {anyOn && <BlockedNotice status={status} onChange={refresh} />}
      {anyOn && status?.allowed && !status.exact && (
        <Tile>
          <Lines title="Exact times are off" lines={['You may hear about a limit late.']} />
          <Button
            label="Allow"
            accessibilityLabel="Allow exact times"
            size="small"
            main
            onPress={async () => {
              await askForExactTimes();
              refresh();
            }}
          />
        </Tile>
      )}
      {access !== 'blocked' && !canCover && limits.some((l) => l.enabled && l.cover) && <CoverNotice />}
      {limits.map(({ app, name, minutes, daysMask, cover, enabled }) => (
        <Tile key={app} className="flex-row items-center gap-3 py-2 pl-2.5 pr-3.5">
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Changes this limit"
            onPress={() => router.push({ pathname: '/limit', params: { app, name } })}
            className="flex-1 flex-row items-center gap-3 active:opacity-60"
          >
            <AppIcon app={app} name={name} />
            <Lines
              title={name}
              lines={[
                `${formatSpan(minutes * 60_000)}, ${formatDays(daysMask).replace('Every', 'every')}`,
                cover ? 'Covered when time is up' : null,
              ]}
              quiet={!enabled}
            />
          </Pressable>
          <Toggle
            label={`Limit ${name}`}
            value={enabled}
            onChange={(on) => setLimitOn(db, app, on)}
          />
        </Tile>
      ))}
      <Button label="Limit another app" main onPress={add} />
    </>
  );
}
