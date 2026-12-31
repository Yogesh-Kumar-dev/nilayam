import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Blessing } from '@/features/reminders/components/blessing';
import { WaterFriend } from '@/features/reminders/components/water-friend';
import { getWaterSettings } from '@/features/reminders/settings';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { feelDone } from '@/shared/lib/touch';
import { Button } from '@/shared/ui/button';
import { Lines, Tile } from '@/shared/ui/tile';
import { Windows } from '@/shared/ui/windows';

import { countGlasses, drinkGlass } from '../water';

const TO_A_ROW = 8;

/** Today's glasses, with a window for each. Tapping the words opens the rest. */
export function WaterCard({ today }: { today: string }) {
  const db = useDb();
  const { glasses, goal } = useQuery((d) => ({
    glasses: countGlasses(d, today),
    goal: getWaterSettings(d).goal,
  }));
  const [drank, setDrank] = useState<number | null>(null);
  const [feast, setFeast] = useState(false);
  const text = `${glasses} of ${goal} ${goal === 1 ? 'glass' : 'glasses'}`;
  return (
    <Tile className="gap-2.5 py-3 pl-3.5 pr-3">
      <View className="flex-row items-center gap-3">
        <WaterFriend width={58} drank={drank} goal={goal} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Water, ${text}`}
          accessibilityHint="Opens your goal and reminders"
          onPress={() => router.push('/water')}
          className="flex-1 active:opacity-60"
        >
          <Lines title="Water" lines={[text]} />
        </Pressable>
        <Button
          label="I drank one"
          size="small"
          main={glasses < goal}
          onPress={() => {
            feelDone();
            drinkGlass(db, today, Date.now());
            setDrank(glasses + 1);
            if (glasses + 1 === goal) setFeast(true);
          }}
        />
      </View>
      {Array.from({ length: Math.ceil(goal / TO_A_ROW) }, (_, row) => (
        <Windows
          key={row}
          count={Math.min(TO_A_ROW, goal - row * TO_A_ROW)}
          lit={Math.max(0, glasses - row * TO_A_ROW)}
          width={26}
          height={36}
          gap={9}
        />
      ))}
      {feast && <Blessing moment="feast" onClose={() => setFeast(false)} />}
    </Tile>
  );
}
