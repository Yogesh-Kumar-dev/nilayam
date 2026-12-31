import { router } from 'expo-router';
import { Fragment } from 'react';
import { View } from 'react-native';

import { BlockedNotice } from '@/features/reminders/components/blocked-notice';
import { getReminderSettings } from '@/features/reminders/settings';
import { useQuery } from '@/shared/db/use-query';
import { dayOfMonth, formatDay } from '@/shared/lib/dates';
import { dial } from '@/shared/lib/open';
import { useNotificationStatus } from '@/shared/notifications/use-status';
import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/empty';
import { IconButton } from '@/shared/ui/icon-button';
import { Text } from '@/shared/ui/text';
import { GroupTitle, Lines, Tile } from '@/shared/ui/tile';

import { getContacts } from '../contacts';
import { describeYears, getUpcoming, type Upcoming } from '../dates';

const SOON = 30;
const add = () => router.push('/special-date');
const kindText = { birthday: 'Birthday', anniversary: 'Anniversary', other: 'Every year' } as const;

function awayText(days: number): string {
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 60) return `In ${days} days`;
  return `In ${Math.round(days / 30.4)} months`;
}

export function DatesTab({ today }: { today: string }) {
  const { status, refresh } = useNotificationStatus();
  const { dates, remind, numbers } = useQuery((d) => ({
    dates: getUpcoming(d, today),
    numbers: new Map(getContacts(d).map((c) => [c.id, c.phones[0]?.number])),
    remind: getReminderSettings(d).dates,
  }));

  if (dates.length === 0) {
    return (
      <Empty
        title="No dates yet"
        text="Add birthdays, anniversaries or anything else that comes round every year."
        action={{ label: 'Add a date', onPress: add }}
      />
    );
  }

  const groups = [
    { label: 'Coming up', items: dates.filter((d) => d.daysAway <= SOON) },
    { label: 'Later', items: dates.filter((d) => d.daysAway > SOON) },
  ];

  return (
    <>
      {remind && dates.some((d) => d.notices > 0) && (
        <BlockedNotice status={status} onChange={refresh} />
      )}
      {groups.map(({ label, items }) =>
        items.length === 0 ? null : (
          <Fragment key={label}>
            <GroupTitle label={label} />
            {items.map((date) => (
              <DateTile
                key={date.id}
                date={date}
                number={date.contactId ? numbers.get(date.contactId) : undefined}
              />
            ))}
          </Fragment>
        ),
      )}
      <Button label="Add a date" main onPress={add} />
    </>
  );
}

function DateTile({ date, number }: { date: Upcoming; number?: string }) {
  const { id, name, kind, year, on, daysAway } = date;
  const years = describeYears(kind, year, on)?.toLowerCase();
  const about = `${kindText[kind]}${years ? `, ${years}` : ''}`;
  return (
    <Tile
      accessibilityLabel={`${name}, ${about}, ${formatDay(on)}, ${awayText(daysAway)}`}
      onPress={() => router.push({ pathname: '/special-date', params: { id: String(id) } })}
      className="flex-row items-center gap-3 py-2.5 pl-2.5 pr-3.5"
    >
      <View className="h-16 w-[54px] items-center justify-center rounded-b-lg rounded-t-[27px] bg-background pt-2">
        <Text maxFontSizeMultiplier={1.2} className="text-fine text-muted">
          {formatDay(on).split(' ')[1].slice(0, 3)}
        </Text>
        <Text maxFontSizeMultiplier={1.2} className="font-display text-[20px] leading-6 text-foreground">
          {dayOfMonth(on)}
        </Text>
      </View>
      <Lines title={name} lines={[about]} />
      <Text className={`text-sub ${daysAway === 0 ? 'font-semibold text-foreground' : 'text-muted'}`}>
        {awayText(daysAway)}
      </Text>
      {number && daysAway === 0 && (
        <IconButton icon="call" label={`Call ${name}`} onPress={() => dial(number)} />
      )}
    </Tile>
  );
}
