import { router } from 'expo-router';
import { Fragment } from 'react';
import { View } from 'react-native';

import { BlockedNotice } from '@/features/reminders/components/blocked-notice';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import {
  countDays,
  daysBetween,
  hasDay,
  formatDays,
  formatDayFrom,
  formatTime,
  minuteOf,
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

import { Lamp } from '../components/lamp';
import { PARTS, partLabels } from '../constants';
import { getOccasions, type Occasion } from '../occasions';
import {
  describeReading,
  getReadings,
  isCounted,
  isForToday,
  partOf,
  type Reading,
} from '../readings';
import { changeDevotionSettings } from '../settings';

const add = () => router.push('/edit-reading');
const addOccasion = () => router.push('/occasion');
const open = ({ id }: Reading) => router.push({ pathname: '/reading', params: { id: String(id) } });

/** "Fridays", or the usual words for more than one day. */
const onDays = (mask: number) =>
  countDays(mask) === 1 ? `${WEEKDAYS.find((_, i) => hasDay(mask, i))}s` : formatDays(mask);

type Props = { today: string; onHide: () => void };

export function DevotionTab({ today, onHide }: Props) {
  const db = useDb();
  const { status, refresh } = useNotificationStatus();
  const { readings, occasions } = useQuery((d) => ({
    readings: getReadings(d, today),
    occasions: getOccasions(d),
  }));

  if (readings.length + occasions.length === 0) {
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
          <Button
            label="I don’t need this room"
            onPress={() => {
              changeDevotionSettings(db, { room: false });
              onHide();
            }}
            className="self-stretch"
          />
          <Text className="pt-1 text-center text-sub text-muted">
            Its door goes away. You can bring it back in settings.
          </Text>
        </View>
      </RoomContext>
    );
  }

  const now = readings.filter((r) => isForToday(r, today));
  const other = readings.filter((r) => !isForToday(r, today));
  const coming = occasions.filter((o) => o.day >= today);
  const past = occasions.filter((o) => o.day < today);
  const reminds = readings.some((r) => r.remind !== 'no') || coming.some((o) => o.notices > 0);
  return (
    <RoomContext value={rooms.devotion}>
      {reminds && <BlockedNotice status={status} onChange={refresh} />}
      {PARTS.map((part) => {
        const items = partOf(now, part);
        return items.length === 0 ? null : (
          <Fragment key={part}>
            <GroupTitle label={partLabels[part]} />
            {items.map((r) => (
              <ReadingRow key={r.id} reading={r} />
            ))}
          </Fragment>
        );
      })}
      {now.length === 0 && readings.length > 0 && (
        <Text className="py-3 text-center text-body text-muted">Nothing for today.</Text>
      )}
      <Button label="Add a reading" main onPress={add} />
      {other.length > 0 && <GroupTitle label="On other days" />}
      {other.map((r) => (
        <Row key={r.id} title={r.name} lines={[onDays(r.daysMask)]} onPress={() => open(r)} />
      ))}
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
  const { name, litAt, count, times } = reading;
  const lit = litAt !== null;
  const line = lit
    ? `Lit at ${formatTime(minuteOf(litAt))}`
    : count > 0 && count < times
      ? `${count} of ${times} so far`
      : describeReading(reading);
  const verb = isCounted(reading) ? 'Count' : 'Read';
  return (
    <Tile
      accessibilityLabel={`${name}, ${line}`}
      accessibilityHint={lit ? undefined : `${verb} it`}
      onPress={() => open(reading)}
      className="flex-row items-center gap-3 py-2.5 pl-2.5 pr-3.5"
    >
      <View className="h-16 w-[58px] items-center justify-end rounded-b-lg rounded-t-[29px] bg-background pb-2">
        <Lamp on={lit} />
      </View>
      <View className="flex-1">
        <Text className="font-semibold text-title text-foreground">{name}</Text>
        <Text numberOfLines={1} className="text-sub text-muted">
          {line}
        </Text>
      </View>
      {!lit && (
        <View aria-hidden className="min-h-11 justify-center rounded-[13px] bg-background px-4">
          <Text className="font-semibold text-body text-foreground">{verb}</Text>
        </View>
      )}
    </Tile>
  );
}

function OccasionRow({ occasion, today }: { occasion: Occasion; today: string }) {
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
  return (
    <Tile
      accessibilityLabel={`${name}, ${formatDayFrom(day, today)}, ${when}`}
      onPress={() => router.push({ pathname: '/occasion', params: { id: String(id) } })}
      className="flex-row items-center gap-3 py-2.5 pl-2.5 pr-3.5"
    >
      <DayDoor day={day} />
      <Lines
        title={name}
        lines={[minuteOfDay === null ? when : `${when}, ${formatTime(minuteOfDay)}`]}
      />
    </Tile>
  );
}
