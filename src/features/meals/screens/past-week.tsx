import { useState } from 'react';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { addDays, formatWeek, mondayOf, WEEKDAYS } from '@/shared/lib/dates';
import { getDiet } from '@/shared/profile/diet';
import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';

import { DayPicker } from '../components/day-picker';
import { MealTile } from '../components/meal-tile';
import { WeekTitle } from '../components/week-title';
import { getNames } from '../plan/describe';
import { copyWeek, getWeek, hasOwnPlan } from '../plan/plans';

type Props = {
  week: string;
  today: string;
  copyTo: string;
  onBefore?: () => void;
  onAfter: () => void;
  onShow: (week: string) => void;
};

/** A week that is over. Each meal can still be put right, and only for its day. */
export function PastWeek({ week, today, copyTo, onBefore, onAfter, onShow }: Props) {
  const db = useDb();
  const monday = mondayOf(today);
  const last = week === addDays(monday, -7);
  const [day, setDay] = useState(0);
  const [sure, setSure] = useState(false);
  const { places, names, replaces } = useQuery((d) => ({
    places: getWeek(d, week, getDiet(d)).places,
    names: getNames(d),
    replaces: hasOwnPlan(d, copyTo),
  }));
  const meals = places.filter((p) => p.weekday === day);
  const target = copyTo === monday ? 'this week' : 'next week';
  const copy = () => {
    if (replaces && !sure) return setSure(true);
    copyWeek(db, week, copyTo);
    onShow(copyTo);
  };

  return (
    <>
      <WeekTitle
        title={last ? 'Last week' : formatWeek(week)}
        week={last ? week : undefined}
        onBefore={onBefore}
        onAfter={onAfter}
      />
      <DayPicker week={week} today={null} value={day} onChange={setDay} />
      {meals.map((place) => (
        <MealTile
          key={place.slotId}
          place={place}
          week={week}
          past
          names={names}
          notes={null}
          hasPicks
        />
      ))}
      {meals.length === 0 && (
        <Text className="px-6 py-8 text-center text-body text-muted">
          Nothing was planned on {WEEKDAYS[day]}.
        </Text>
      )}
      <Text className="px-1 text-sub text-muted">
        This is what was planned. If you had something else, tap the meal to change it.
      </Text>
      {places.some((p) => p.meal) && (
        <Button
          label={sure ? `Tap again to replace ${target}` : `Use these meals ${target}`}
          onPress={copy}
        />
      )}
      {!last && <Button label="Back to this week" onPress={() => onShow(monday)} />}
    </>
  );
}
