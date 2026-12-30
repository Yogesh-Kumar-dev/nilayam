import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { useQuery } from '@/shared/db/use-query';
import { formatDay, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { useNotificationStatus } from '@/shared/notifications/use-status';
import { Empty } from '@/shared/ui/empty';
import { Pill } from '@/shared/ui/pill';

import { BlockedNotice } from '../components/blocked-notice';
import { describeYears, getUpcoming, type Upcoming } from '../dates';
import { getReminderSettings } from '../settings';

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
  const { dates, remind } = useQuery((d) => ({
    dates: getUpcoming(d, today),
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
    <ScrollView className="flex-1" contentContainerClassName="pb-6">
      {remind && dates.some((d) => d.notices > 0) && (
        <BlockedNotice status={status} onChange={refresh} />
      )}
      {groups.map(({ label, items }) =>
        items.length === 0 ? null : (
          <View key={label}>
            <Text
              accessibilityRole="header"
              className="border-b border-line px-4 pb-2 pt-5 text-meta text-muted"
            >
              {label}
            </Text>
            {items.map((date) => (
              <DateRow key={date.id} date={date} />
            ))}
          </View>
        ),
      )}
      <View className="p-4">
        <Pill label="Add a date" onPress={add} />
      </View>
    </ScrollView>
  );
}

function DateRow({ date }: { date: Upcoming }) {
  const { id, name, kind, year, on, daysAway } = date;
  const years = describeYears(kind, year, on)?.toLowerCase();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/special-date', params: { id: String(id) } })}
      className="flex-row items-center gap-3 border-b border-line px-4 py-3.5 active:opacity-60"
    >
      <View className="flex-1">
        <Text className="text-meta text-muted">
          {WEEKDAYS[weekdayOf(on)]}, {formatDay(on)}
        </Text>
        <Text className="text-body font-semibold text-foreground">{name}</Text>
        <Text className="text-body text-muted">
          {kindText[kind]}
          {years ? `, ${years}` : ''}
        </Text>
      </View>
      <Text
        className={`text-body ${daysAway === 0 ? 'font-semibold text-foreground' : 'text-muted'}`}
      >
        {awayText(daysAway)}
      </Text>
    </Pressable>
  );
}
