import { useState } from 'react';
import { View } from 'react-native';

import { useQuery } from '@/shared/db/use-query';
import { addDays, mondayOf } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { getDiet } from '@/shared/profile/diet';
import { Choices } from '@/shared/ui/form';

import { getWeek } from '../plan/plans';
import { NextWeek } from './next-week';
import { ThisWeek } from './this-week';

const WEEKS = [
  { value: 'this', label: 'This week' },
  { value: 'next', label: 'Next week' },
] as const;

type Which = (typeof WEEKS)[number]['value'];

export function WeekTab() {
  const today = useToday();
  // A new day starts again from today.
  return <Weeks key={today} today={today} />;
}

function Weeks({ today }: { today: string }) {
  const [which, setWhich] = useState<Which>('this');
  const monday = mondayOf(today);
  const planned = useQuery((d) => getWeek(d, monday, getDiet(d)).plan !== null);

  return (
    <View className="flex-1">
      {planned && (
        <View className="px-4 pt-3">
          <Choices label="Week" options={WEEKS} value={which} onChange={setWhich} />
        </View>
      )}
      {planned && which === 'next' ? (
        <NextWeek week={addDays(monday, 7)} />
      ) : (
        <ThisWeek today={today} />
      )}
    </View>
  );
}
