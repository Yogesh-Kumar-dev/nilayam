import { router } from 'expo-router';
import { useState } from 'react';

import { wordsFor } from '@/features/family/people';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { addDays, mondayOf, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { getDiet } from '@/shared/profile/diet';
import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';
import { Row } from '@/shared/ui/tile';
import { ToggleRow } from '@/shared/ui/toggle';

import { KeepInMind } from '../components/keep-in-mind';
import { BetterTile } from '../components/better-tile';
import { DayPicker } from '../components/day-picker';
import { MealTile } from '../components/meal-tile';
import { StartWeek } from '../components/start-week';
import { WeekTitle } from '../components/week-title';
import { canFill, countPicks } from '../plan/counts';
import { getNames } from '../plan/describe';
import {
  copyLastWeek,
  fillGaps,
  getBetterMeals,
  isLeft,
  getWeek,
  hasPlan,
  isRepeating,
  planWeek,
  setRepeating,
  startEmpty,
} from '../plan/plans';
import {
  choicesAt,
  getNotes,
  getTable,
  getVisitors,
  joinNames,
  setHome,
} from '../table';

type Props = {
  today: string;
  /** Undefined when there is no week before this one. */
  onBefore?: () => void;
  onNext: () => void;
  onDishes: () => void;
};

export function ThisWeek({ today, onBefore, onNext, onDishes }: Props) {
  const db = useDb();
  const week = mondayOf(today);
  // Days gone by are left as they were.
  const from = weekdayOf(today);
  const [day, setDay] = useState(weekdayOf(today));
  const { diet, table, visitors, better, names, plan, places, repeats, hadLastWeek } = useQuery(
    (d) => {
      const current = getDiet(d);
      // Read once and shared, as it looks at every dish and answer.
      const atHome = getTable(d, current);
      const found = getBetterMeals(d, week, current, from, atHome);
      return {
        diet: current,
        table: atHome,
        visitors: getVisitors(d),
        better: isLeft(d, week, found) ? [] : found,
        names: getNames(d),
        ...getWeek(d, week, current, atHome),
        repeats: isRepeating(d, week),
        hadLastWeek: hasPlan(d, addDays(week, -7)),
      };
    },
  );
  const picks = table.cards;
  const choices = choicesAt(table);
  const silent = table.eaters
    .filter((e) => e.id !== null && e.answers.size === 0)
    .map((e) => e.name);
  const meals = places.filter((p) => p.weekday === day);

  if (!plan) {
    return (
      <>
        <WeekTitle title="Plan your week" week={week} onBefore={onBefore} />
        <StartWeek
          counts={countPicks(places, picks)}
          table={table}
          fillLabel="Fill my week"
          onFill={() => planWeek(db, week, diet)}
          onChoose={() => startEmpty(db, week)}
          onCopy={hadLastWeek ? () => copyLastWeek(db, week) : undefined}
        />
      </>
    );
  }
  const fillable = canFill(
    places.filter((p) => p.weekday >= from),
    choices,
  );
  const ahead = day - from;
  return (
    <>
      <WeekTitle title="This week" onBefore={onBefore} onAfter={onNext} />
      <DayPicker week={week} today={weekdayOf(today)} value={day} onChange={setDay} />
      {/* Only what is next. Nobody needs telling about Friday on a Monday. */}
      {(ahead === 0 || ahead === 1) && meals.some((m) => m.meal || m.off) && (
        <Button
          label={ahead === 0 ? 'Send today’s meals' : 'Send tomorrow’s meals'}
          icon="send"
          main={!fillable}
          onPress={() =>
            router.push({
              pathname: '/send-meals',
              params: { when: ahead === 0 ? 'today' : 'tomorrow' },
            })
          }
        />
      )}
      {visitors.map(({ id, name, gender, home }) => (
        <ToggleRow
          key={id}
          label={`${name} is ${home ? 'home' : 'away'}`}
          detail={
            home
              ? 'Counted in the meals from today'
              : `Turn it on when ${wordsFor(gender).they === 'they' ? 'they come' : `${wordsFor(gender).they} comes`} home`
          }
          value={home}
          onChange={(on) => setHome(db, id, on)}
        />
      ))}
      {silent.length > 0 && (
        <Row
          title={`${joinNames(silent)} ${silent.length === 1 ? 'hasn’t' : 'haven’t'} said what they like yet`}
          lines={['Ask them, and the week can suit them too']}
          onPress={onDishes}
        />
      )}
      {better.length > 0 && <BetterTile week={week} better={better} />}
      <KeepInMind table={table} />
      {meals.map((place) => (
        <MealTile
          key={place.slotId}
          place={place}
          week={week}
          past={day < from}
          names={names}
          notes={place.meal && day >= from ? getNotes(table, place.meal, place.mealType) : null}
        />
      ))}
      {meals.length === 0 && (
        <Text className="px-6 py-8 text-center text-body text-muted">
          No meal times on {WEEKDAYS[day]}.
        </Text>
      )}
      {fillable && (
        <Button label="Fill the empty meals" main onPress={() => fillGaps(db, week, diet, from)} />
      )}
      <ToggleRow
        label="Repeat every week"
        detail={
          !repeats
            ? 'Next week starts empty'
            : plan.repeats
              ? 'Same meals until you change them'
              : 'Changes made just for this week don’t repeat'
        }
        value={repeats}
        onChange={(on) => setRepeating(db, week, on)}
      />
    </>
  );
}
