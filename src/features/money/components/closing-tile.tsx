import { View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { formatDay, MONTHS } from '@/shared/lib/dates';
import { formatRupees } from '@/shared/lib/money';
import { Button } from '@/shared/ui/button';
import { Lines, Tile } from '@/shared/ui/tile';

import type { Closing } from '../money';
import { answerLeftover, type Month } from '../months';

/** "January", or "the month to 24 January" when it starts on another day. */
export const nameOf = ({ start, end }: Month) =>
  start.endsWith('-01') ? MONTHS[Number(start.slice(5, 7)) - 1] : `the month to ${formatDay(end)}`;

/** What could make the amount left wrong, so nobody adds money that isn't there. */
export function doubtOf({ month, unknown, recorded }: Closing): string | null {
  if (!recorded) return `No expenses were written down in ${nameOf(month)}, so it may be less.`;
  if (unknown.length > 0) return `${unknown.join(' and ')} isn’t filled in yet, so it may be less.`;
  return null;
}

/** Asks once what to do with the money a month left. */
export function ClosingTile({ closing }: { closing: Closing }) {
  const db = useDb();
  const { month, left } = closing;
  const doubt = doubtOf(closing);
  return (
    <Tile className="gap-3 rounded-3xl p-4">
      <Lines
        title={`${formatRupees(left)} left from ${nameOf(month)}`}
        lines={['What should happen to it?', ...(doubt ? [doubt] : [])]}
      />
      <View className="flex-row gap-2">
        <View className="flex-1">
          <Button label="Start fresh" onPress={() => answerLeftover(db, month, 'fresh')} />
        </View>
        <View className="flex-1">
          <Button label="Add it on" main onPress={() => answerLeftover(db, month, 'carry')} />
        </View>
      </View>
    </Tile>
  );
}
