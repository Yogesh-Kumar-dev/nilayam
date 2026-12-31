import { useState } from 'react';

import { useQuery } from '@/shared/db/use-query';
import { addDays, mondayOf } from '@/shared/lib/dates';

import { hasPlan } from '../plan/plans';
import { NextWeek } from './next-week';
import { ThisWeek } from './this-week';

export function WeekTab({ today, onDishes }: { today: string; onDishes: () => void }) {
  const [next, setNext] = useState(false);
  const monday = mondayOf(today);
  const planned = useQuery((d) => hasPlan(d, monday));

  return planned && next ? (
    <NextWeek week={addDays(monday, 7)} onBack={() => setNext(false)} />
  ) : (
    <ThisWeek today={today} onNext={() => setNext(true)} onDishes={onDishes} />
  );
}
