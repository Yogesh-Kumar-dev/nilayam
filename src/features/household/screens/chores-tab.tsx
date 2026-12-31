import { router } from 'expo-router';
import { Fragment } from 'react';
import { Pressable, View } from 'react-native';

import { BlockedNotice } from '@/features/reminders/components/blocked-notice';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { daysBetween, formatDay, formatSpan, formatTime, minuteOf, timeOn, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { useMinute } from '@/shared/lib/use-minute';
import { useNotificationStatus } from '@/shared/notifications/use-status';
import { rooms } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/empty';
import { Text } from '@/shared/ui/text';
import { GroupTitle, Lines, Row, Tile } from '@/shared/ui/tile';

import { describeRepeat, finishChore, getChores, startChore, type ChoreNow } from '../chores';
import { getThings } from '../things';

const add = () => router.push('/chore');
const edit = (id: number) => router.push({ pathname: '/chore', params: { id: String(id) } });

const about = (c: ChoreNow) => `${formatSpan(c.minutes * 60_000)}, ${describeRepeat(c)}`;

function awayText(day: string, today: string): string {
  const days = daysBetween(today, day);
  if (days === 1) return 'Tomorrow';
  if (days < 7) return WEEKDAYS[weekdayOf(day)];
  return days < 60 ? formatDay(day) : `In ${Math.round(days / 30.4)} months`;
}

function lateText(c: ChoreNow, today: string, now: number): string {
  const days = daysBetween(c.day, today);
  if (days > 0) return `${days === 1 ? 'Yesterday' : formatDay(c.day)}, ${days} ${days === 1 ? 'day' : 'days'} late`;
  return `${formatTime(c.minuteOfDay)}, ${formatSpan(now - timeOn(c.day, c.minuteOfDay))} late`;
}

/** With the name of the thing it is for. */
const aboutWith = (c: ChoreNow, names: Map<number, string>) =>
  [c.thingId && names.get(c.thingId), describeRepeat(c)].filter(Boolean).join(', ');

export function ChoresTab({ today }: { today: string }) {
  const now = useMinute();
  // A new minute can make one late, so the list is read again.
  return <Chores key={now} today={today} now={now} />;
}

function Chores({ today, now }: { today: string; now: number }) {
  const { status, refresh } = useNotificationStatus();
  const { chores, names } = useQuery((d) => ({
    chores: getChores(d, now),
    names: new Map(getThings(d).map((t) => [t.id, t.name])),
  }));

  if (chores.length === 0) {
    return (
      <Empty
        title="No chores yet"
        text="Add something like watering the plants. You’ll hear a knock when it’s time, and another to check it’s done."
        action={{ label: 'Add a chore', onPress: add }}
      />
    );
  }

  const open = chores.filter((c) => c.state === 'doing' || c.state === 'late' || c.state === 'due');
  const groups = [
    { label: 'Later', items: chores.filter((c) => c.state === 'later') },
    { label: 'Finished', items: chores.filter((c) => c.state === 'finished') },
  ];
  return (
    <>
      <BlockedNotice status={status} onChange={refresh} />
      <GroupTitle label="Today" />
      {open.length === 0 && (
        <Text className="px-1 pb-1 text-body text-muted">Nothing left to do today.</Text>
      )}
      {open.map((c) => (
        <OpenChore
          key={c.id}
          chore={c}
          thing={c.thingId ? names.get(c.thingId) : undefined}
          today={today}
          now={now}
        />
      ))}
      {groups.map(({ label, items }) =>
        items.length === 0 ? null : (
          <Fragment key={label}>
            <GroupTitle label={label} />
            {items.map((c) => (
              <Row
                key={c.id}
                title={c.name}
                lines={[c.thingId ? aboutWith(c, names) : about(c)]}
                side={c.state === 'later' ? awayText(c.day, today) : null}
                quiet={c.state === 'finished'}
                onPress={() => edit(c.id)}
              />
            ))}
          </Fragment>
        ),
      )}
      <Button label="Add a chore" main onPress={add} />
    </>
  );
}

type OpenProps = { chore: ChoreNow; thing?: string; today: string; now: number };

function OpenChore({ chore, thing, today, now }: OpenProps) {
  const db = useDb();
  const { id, name, day, state, log, minuteOfDay } = chore;
  const doing = state === 'doing' && log?.startedAt;
  const left = Math.ceil(((log?.checkAt ?? now) - now) / 60_000);
  const above = doing
    ? `Started at ${formatTime(minuteOf(doing))}`
    : state === 'late'
      ? lateText(chore, today, now)
      : formatTime(minuteOfDay);
  const line = doing ? (left > 0 ? `${left} min left` : 'Time is up') : about(chore);
  return (
    <Tile color={doing ? rooms.household.walls[1] : undefined}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${above}, ${line}`}
        accessibilityHint="Changes this chore"
        onPress={() => edit(id)}
        className="flex-1 active:opacity-60"
      >
        <Lines above={above} alert={state === 'late'} title={name} lines={[thing, line]} />
      </Pressable>
      <View>
        {doing ? (
          <Button label="Done" accessibilityLabel={`${name} is done`} size="small" main onPress={() => finishChore(db, id, day, 'done', Date.now())} />
        ) : (
          <Button
            label="Start"
            accessibilityLabel={`Start ${name}`}
            size="small"
            main={state === 'late' || now >= timeOn(day, minuteOfDay)}
            onPress={() => startChore(db, id, day, Date.now())}
          />
        )}
      </View>
    </Tile>
  );
}
