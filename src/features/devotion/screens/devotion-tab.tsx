import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { BlockedNotice } from '@/features/reminders/components/blocked-notice';
import { noteFor } from '@/features/shopping/notes';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import {
  daysBetween,
  formatDayFrom,
  formatTime,
  WEEKDAYS,
  weekdayOf,
} from '@/shared/lib/dates';
import { useNotificationStatus } from '@/shared/notifications/use-status';
import { rooms } from '@/shared/theme/colors';
import { RoomContext } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { DayDoor } from '@/shared/ui/day-door';
import { Text } from '@/shared/ui/text';
import { GroupTitle, Lines, LinkRow, Row, Tile } from '@/shared/ui/tile';

import { Lamp } from '@/shared/ui/lamp';
import { Temple } from '../components/temple';
import { getOccasions, type Occasion } from '../occasions';
import { describeRounds, getPradakshinas, type Pradakshina } from '../pradakshinas';
import {
  describeCount,
  describeReading,
  getReadings,
  isCounted,
  type Reading,
} from '../readings';

const add = () => router.push('/edit-reading');
const addWalk = () => router.push('/edit-pradakshina');
const addOccasion = () => router.push('/occasion');
const open = ({ id }: Reading) => router.push({ pathname: '/reading', params: { id: String(id) } });

export function DevotionTab({ today }: { today: string }) {
  const { status, refresh } = useNotificationStatus();
  const { readings, walks, occasions } = useQuery((d) => ({
    walks: getPradakshinas(d, today),
    readings: getReadings(d, today),
    occasions: getOccasions(d),
  }));

  if (readings.length + walks.length + occasions.length === 0) {
    return (
      <RoomContext value={rooms.devotion}>
        <View className="items-center gap-2 px-3 pt-5">
          <Lamp on={false} size={84} />
          <Text className="pt-2 text-center font-display text-name text-foreground">
            A quiet corner
          </Text>
          <Text className="pb-3 text-center text-title leading-6 text-muted">
            Keep what you read or pray each day, in any language and any faith.
          </Text>
          <Button label="Add a reading" main onPress={add} className="self-stretch" />
          <Button label="Count pradakshinas" onPress={addWalk} className="self-stretch" />
        </View>
      </RoomContext>
    );
  }

  const coming = occasions.filter((o) => o.day >= today);
  const past = occasions.filter((o) => o.day < today);
  const reminds = readings.some((r) => r.remind !== 'no') || coming.some((o) => o.notices > 0);
  return (
    <RoomContext value={rooms.devotion}>
      {reminds && <BlockedNotice status={status} onChange={refresh} />}
      {walks.length > 0 && <GroupTitle label="Readings" />}
      {readings.map((r) => (
        <ReadingRow key={r.id} reading={r} />
      ))}
      <Button label="Add a reading" main onPress={add} />
      {walks.length > 0 && <GroupTitle label="Pradakshinas" />}
      {walks.map((w) => (
        <WalkRow key={w.id} walk={w} />
      ))}
      <Button
        label={walks.length > 0 ? 'Another god or temple' : 'Count pradakshinas'}
        onPress={addWalk}
      />
      {coming.length > 0 && <GroupTitle label="Coming up" />}
      {coming.map((o) => (
        <OccasionRow key={o.id} occasion={o} today={today} />
      ))}
      {past.length > 0 && <GroupTitle label="When is the next one?" />}
      {past.map((o) => (
        <Row
          key={o.id}
          title={o.name}
          lines={[`It was on ${formatDayFrom(o.day, today)}`]}
          side="Set the date"
          onPress={() => router.push({ pathname: '/occasion', params: { id: String(o.id) } })}
        />
      ))}
      <LinkRow label="Add a festival or a pooja" onPress={addOccasion} />
    </RoomContext>
  );
}

function ReadingRow({ reading }: { reading: Reading }) {
  const { name, count } = reading;
  const line = describeCount(reading) || describeReading(reading);
  const verb = isCounted(reading) ? 'Count' : 'Read';
  return (
    <Tile
      accessibilityLabel={`${name}, ${line}`}
      accessibilityHint={`${verb} it`}
      onPress={() => open(reading)}
      className="flex-row items-center gap-3 py-2.5 pl-2.5 pr-3.5"
    >
      <View className="h-16 w-[58px] items-center justify-end rounded-b-lg rounded-t-[29px] bg-background pb-2">
        <Lamp on={count > 0} />
      </View>
      <View className="flex-1">
        <Text className="font-semibold text-title text-foreground">{name}</Text>
        <Text numberOfLines={1} className="text-sub text-muted">
          {line}
        </Text>
      </View>
      <View aria-hidden className="min-h-11 justify-center rounded-[13px] bg-background px-4">
        <Text className="font-semibold text-body text-foreground">{verb}</Text>
      </View>
    </Tile>
  );
}

function WalkRow({ walk }: { walk: Pradakshina }) {
  const { id, god, temple, count } = walk;
  const line = describeRounds(walk);
  return (
    <Tile
      accessibilityLabel={[god, temple, line].filter(Boolean).join(', ')}
      accessibilityHint="Count rounds"
      onPress={() => router.push({ pathname: '/pradakshina', params: { id: String(id) } })}
      className="flex-row items-center gap-3 py-2.5 pl-2.5 pr-3.5"
    >
      <View className="h-16 w-[58px] items-center justify-end rounded-b-lg rounded-t-[29px] bg-background pb-1.5">
        <Temple on={count > 0} size={36} />
      </View>
      <Lines title={god} lines={[temple, line]} />
      <View aria-hidden className="min-h-11 justify-center rounded-[13px] bg-background px-4">
        <Text className="font-semibold text-body text-foreground">Count</Text>
      </View>
    </Tile>
  );
}

function OccasionRow({ occasion, today }: { occasion: Occasion; today: string }) {
  const db = useDb();
  const { id, name, day, minuteOfDay } = occasion;
  const away = daysBetween(today, day);
  const when =
    away === 0
      ? 'Today'
      : away === 1
        ? 'Tomorrow'
        : away < 7
          ? WEEKDAYS[weekdayOf(day)]
          : `In ${away} days`;
  const write = () => {
    const begun = noteFor(db, name);
    router.push({
      pathname: '/shopping-note',
      params: begun === undefined ? { new: '1', name } : { id: String(begun) },
    });
  };
  return (
    // Two things to tap, side by side, as a button inside a button can't be reached.
    <Tile className="flex-row items-center gap-2 py-2.5 pl-2.5 pr-2.5">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${formatDayFrom(day, today)}, ${when}`}
        onPress={() => router.push({ pathname: '/occasion', params: { id: String(id) } })}
        className="flex-1 flex-row items-center gap-3 active:opacity-60"
      >
        <DayDoor day={day} />
        <Lines
          title={name}
          lines={[minuteOfDay === null ? when : `${when}, ${formatTime(minuteOfDay)}`]}
        />
      </Pressable>
      <Button
        label="Shopping"
        accessibilityLabel={`Shopping note for ${name}`}
        size="small"
        onPress={write}
      />
    </Tile>
  );
}
