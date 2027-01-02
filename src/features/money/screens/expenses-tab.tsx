import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useQuery } from '@/shared/db/use-query';
import { addDays, formatDay, formatMonth, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { formatRupees } from '@/shared/lib/money';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { Empty } from '@/shared/ui/empty';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';
import { GroupTitle } from '@/shared/ui/tile';

import { SpentRow } from '../components/spent-row';
import type { MoneyKind } from '../constants';
import { getEnvelopes, outsideEnvelopes } from '../envelopes';
import { kinds } from '../kinds';
import { getSpent } from '../money';
import { getMoneySettings, monthAfter, monthBefore, monthOf } from '../months';

const add = () => router.push('/expense');

function dayName(day: string, today: string): string {
  const on = formatDay(day);
  if (day === today) return `Today, ${on}`;
  if (day === addDays(today, -1)) return `Yesterday, ${on}`;
  return `${WEEKDAYS[weekdayOf(day)]}, ${on}`;
}

type Props = {
  today: string;
  kind: MoneyKind | null;
  /** With a kind, leaves regulars out. */
  everyday: boolean;
  onKind: (kind: MoneyKind | null) => void;
};

export function ExpensesTab({ today, kind, everyday, onKind }: Props) {
  const [anchor, setAnchor] = useState(today);
  // A new month is a new list: a query only runs again when the data changes.
  return (
    <Month
      key={anchor}
      anchor={anchor}
      onMove={setAnchor}
      today={today}
      kind={kind}
      everyday={everyday}
      onKind={onKind}
    />
  );
}

type MonthProps = Props & { anchor: string; onMove: (day: string) => void };

function Month({ anchor, onMove, today, kind, everyday, onKind }: MonthProps) {
  const { month, startDay, all, envelopes } = useQuery((d) => {
    const settings = getMoneySettings(d);
    const found = monthOf(anchor, settings.startDay);
    const to = found.end < today ? found.end : today;
    return {
      month: found,
      startDay: settings.startDay,
      all: getSpent(d, found.start, to),
      envelopes: getEnvelopes(d, found),
    };
  });
  // The same as the doors counted: without regulars, and without what an envelope paid.
  const from = everyday
    ? outsideEnvelopes(
        all.filter((i) => i.from !== 'regular'),
        envelopes,
      )
    : all;
  const items = kind ? from.filter((i) => i.kind === kind) : all;
  const title =
    startDay === 1
      ? formatMonth(month.start)
      : `${formatDay(month.start)} to ${formatDay(month.end)}`;
  const days = [...new Set(items.map((i) => i.day))];
  const total = items.reduce((sum, i) => sum + i.amount, 0);
  return (
    <>
      <View className="flex-row items-center justify-between">
        <Arrow
          label="The month before"
          icon="back"
          onPress={() => onMove(monthBefore(month, startDay).start)}
        />
        <View className="flex-1 items-center">
          <Text accessibilityRole="header" className="font-semibold text-title text-foreground">
            {title}
          </Text>
          <Text accessibilityLiveRegion="polite" className="text-sub text-muted">
            {formatRupees(total)} spent
          </Text>
        </View>
        <Arrow
          label="The month after"
          icon="forward"
          onPress={month.end < today ? () => onMove(monthAfter(month, startDay).start) : undefined}
        />
      </View>
      {kind && (
        <View className="flex-row">
          <Chip
            label={`Only ${kinds[kind].label.toLowerCase()}${everyday ? ', everyday money' : ''}`}
            on
            role="checkbox"
            onPress={() => onKind(null)}
          />
        </View>
      )}
      {items.length === 0 ? (
        <Empty
          title="Nothing spent"
          text="What you pay for shows up here, day by day."
          action={{ label: 'Add an expense', onPress: add }}
        />
      ) : (
        <Button label="Add an expense" main onPress={add} />
      )}
      {days.map((day) => (
        <Fragment key={day}>
          <GroupTitle label={dayName(day, today)} />
          {items
            .filter((i) => i.day === day)
            .map((item) => (
              <SpentRow key={item.key} item={item} />
            ))}
        </Fragment>
      ))}
    </>
  );
}

type ArrowProps = {
  label: string;
  icon: 'back' | 'forward';
  onPress?: () => void;
};
const Arrow = ({ label, icon, onPress }: ArrowProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    disabled={!onPress}
    onPress={onPress}
    className={`h-12 w-12 items-center justify-center active:opacity-60 ${onPress ? '' : 'opacity-25'}`}
  >
    <Icon name={icon} />
  </Pressable>
);
