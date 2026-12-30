import { useState } from 'react';

import { useQuery } from '@/shared/db/use-query';
import { addDays, mondayOf } from '@/shared/lib/dates';
import { getDiet } from '@/shared/profile/diet';

import { getWeek } from '../plan/plans';
import { NextWeek } from './next-week';
import { ThisWeek } from './this-week';

export function WeekTab({ today }: { today: string }) {
  const [next, setNext] = useState(false);
  const monday = mondayOf(today);
  const planned = useQuery((d) => getWeek(d, monday, getDiet(d)).plan !== null);

  return planned && next ? (
    <NextWeek week={addDays(monday, 7)} onBack={() => setNext(false)} />
  ) : (
    <ThisWeek today={today} onNext={() => setNext(true)} />
  );
}
