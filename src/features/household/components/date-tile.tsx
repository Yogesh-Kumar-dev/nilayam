import { router } from 'expo-router';

import { formatDay } from '@/shared/lib/dates';
import { dial } from '@/shared/lib/open';
import { DayDoor } from '@/shared/ui/day-door';
import { IconButton } from '@/shared/ui/icon-button';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';

import { describeYears, type Upcoming } from '../dates';

const kindText = {
  birthday: 'Birthday',
  anniversary: 'Anniversary',
  other: 'Every year',
  remembrance: 'Remembered',
} as const;

function awayText(days: number): string {
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 60) return `In ${days} days`;
  return `In ${Math.round(days / 30.4)} months`;
}

type Props = {
  date: Upcoming;
  number?: string;
  /** On the page of whose day it is, where the name goes without saying. */
  own?: boolean;
};

/** A birthday or another yearly day, with a call button when it is today. */
export function DateTile({ date, number, own }: Props) {
  const { id, name, kind, year, on, daysAway } = date;
  const years = describeYears(kind, year, on)?.toLowerCase();
  const about = `${kindText[kind]}${years ? `, ${years}` : ''}`;
  return (
    <Tile
      accessibilityLabel={`${name}, ${about}, ${formatDay(on)}, ${awayText(daysAway)}`}
      onPress={() => router.push({ pathname: '/special-date', params: { id: String(id) } })}
      className="flex-row items-center gap-3 py-2.5 pl-2.5 pr-3.5"
    >
      <DayDoor day={on} />
      <Lines
        title={own && kind !== 'other' ? kindText[kind] : name}
        lines={[own ? describeYears(kind, year, on) : about]}
      />
      <Text
        className={`text-sub ${daysAway === 0 ? 'font-semibold text-foreground' : 'text-muted'}`}
      >
        {awayText(daysAway)}
      </Text>
      {number && daysAway === 0 && (
        <IconButton icon="call" label={`Call ${name}`} onPress={() => dial(number)} />
      )}
    </Tile>
  );
}
