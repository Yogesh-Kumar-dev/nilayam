import { View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { Button } from '@/shared/ui/button';
import { Lines, Tile } from '@/shared/ui/tile';

import { leaveAsIs, suitEveryone, type Better } from '../plan/plans';
import { joinNames } from '../table';

/** Offers to change the meals that aren't for someone. The cook can leave them. */
export function BetterTile({ week, better }: { week: string; better: readonly Better[] }) {
  const db = useDb();
  const n = better.length;
  const who = [...new Set(better.flatMap((b) => b.who))].map((w) => (w === 'You' ? 'you' : w));
  const visit = better.every((b) => b.scope === 'week');
  const swap = `Swap ${n === 1 ? 'it for one that suits' : 'them for ones that suit'} more of you`;
  return (
    <Tile className="gap-2.5 p-3.5">
      <View className="flex-row">
        <Lines
          title={`${n} ${n === 1 ? 'meal isn’t' : 'meals aren’t'} for ${joinNames(who)}`}
          lines={[visit ? `${swap}, just for that week.` : `${swap}. The rest stay as they are.`]}
        />
      </View>
      <View className="flex-row gap-2">
        <Button
          label={n === 1 ? 'Swap it' : `Swap these ${n}`}
          size="small"
          className="flex-1"
          onPress={() => suitEveryone(db, week, better)}
        />
        <Button
          label="Leave it"
          size="small"
          className="flex-1"
          onPress={() => leaveAsIs(db, week, better)}
        />
      </View>
    </Tile>
  );
}
