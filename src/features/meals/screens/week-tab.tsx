import { useState } from 'react';

import { useQuery } from '@/shared/db/use-query';
import { addDays, mondayOf } from '@/shared/lib/dates';

import { firstPastWeek } from '../plan/past';
import { hasPlan } from '../plan/plans';
import { NextWeek } from './next-week';
import { PastWeek } from './past-week';
import { ThisWeek } from './this-week';

export function WeekTab({ today, onDishes }: { today: string; onDishes: () => void }) {
  const monday = mondayOf(today);
  const next = addDays(monday, 7);
  const [week, setWeek] = useState(monday);
  const { planned, first } = useQuery((d) => ({
    planned: hasPlan(d, monday),
    first: firstPastWeek(d, today),
  }));
  const before = first !== null && first < week ? () => setWeek(addDays(week, -7)) : undefined;

  if (week < monday) {
    return (
      <PastWeek
        key={week}
        week={week}
        today={today}
        // A copy goes into the first week that can take one.
        copyTo={planned ? next : monday}
        onBefore={before}
        onAfter={() => setWeek(addDays(week, 7))}
        onShow={setWeek}
      />
    );
  }
  return planned && week === next ? (
    <NextWeek week={next} onBack={() => setWeek(monday)} />
  ) : (
    <ThisWeek
      today={today}
      onBefore={before}
      onNext={() => setWeek(next)}
      onDishes={onDishes}
    />
  );
}
