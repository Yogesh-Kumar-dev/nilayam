import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { wordsFor } from '@/features/family/people';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { addDays, dayOfMonth, formatTime, mondayOf, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { getDiet } from '@/shared/profile/diet';
import { useRoom } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';
import { Lines, Row, Tile } from '@/shared/ui/tile';
import { ToggleRow } from '@/shared/ui/toggle';

import { MealNotes } from '../components/meal-notes';
import { BetterTile } from '../components/better-tile';
import { MealPlate } from '../components/meal-plate';
import { OffPlate } from '../components/off-plate';
import { StartWeek } from '../components/start-week';
import { WeekTitle } from '../components/week-title';
import { canFill, countPicks } from '../plan/counts';
import { describeMeal, getNames, type Names } from '../plan/describe';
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
  type PlannedPlace,
} from '../plan/plans';
import { describeOff, warningText } from '../labels';
import { getSuitability } from '../suitability';
import { getNotes, getTable, getVisitors, joinNames, setHome, type Notes } from '../table';

type Props = { today: string; onNext: () => void; onDishes: () => void };

export function ThisWeek({ today, onNext, onDishes }: Props) {
  const db = useDb();
  const week = mondayOf(today);
  // Days gone by are left as they were.
  const from = weekdayOf(today);
  const [day, setDay] = useState(weekdayOf(today));
  const { diet, table, visitors, better, names, suitability, plan, places, repeats, hadLastWeek } =
    useQuery((d) => {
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
        suitability: getSuitability(d, current),
        ...getWeek(d, week, current, atHome),
        repeats: isRepeating(d, week),
        hadLastWeek: hasPlan(d, addDays(week, -7)),
      };
    });
  const picks = table.cards;
  const silent = table.eaters
    .filter((e) => e.id !== null && e.answers.size === 0)
    .map((e) => e.name);
  const meals = places.filter((p) => p.weekday === day);

  if (!plan) {
    return (
      <>
        <WeekTitle title="Plan your week" week={week} />
        <StartWeek
          counts={countPicks(places, picks)}
          table={table}
          fillLabel="Fill my week"
          onFill={() => planWeek(db, week, diet)}
          onCopy={hadLastWeek ? () => copyLastWeek(db, week) : undefined}
        />
      </>
    );
  }
  return (
    <>
      <WeekTitle title="This week" action={{ label: 'Next week', onPress: onNext }} />
      <DayPicker week={week} today={weekdayOf(today)} value={day} onChange={setDay} />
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
      {meals.map((place) => (
        <MealTile
          key={place.slotId}
          place={place}
          week={week}
          past={day < from}
          names={names}
          notes={place.meal && day >= from ? getNotes(table, place.meal, place.mealType) : null}
          warning={place.meal && warningText(suitability.warnings(place.meal))}
          hasPicks={picks[place.mealType].length > 0}
        />
      ))}
      {meals.length === 0 && (
        <Text className="px-6 py-8 text-center text-body text-muted">
          No meal times on {WEEKDAYS[day]}.
        </Text>
      )}
      {canFill(
        places.filter((p) => p.weekday >= from),
        picks,
      ) && (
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

type DayPickerProps = {
  week: string;
  today: number;
  value: number;
  onChange: (weekday: number) => void;
};

function DayPicker({ week, today, value, onChange }: DayPickerProps) {
  const { accent, tint } = useRoom();
  return (
    <View accessibilityRole="tablist" className="flex-row gap-[5px]">
      {WEEKDAYS.map((name, i) => {
        const selected = i === value;
        return (
          <Pressable
            key={name}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={`${name}${i === today ? ', today' : ''}`}
            onPress={() => onChange(i)}
            style={{
              backgroundColor: selected ? accent : tint,
              borderColor: i === today ? accent : tint,
            }}
            className="h-[66px] flex-1 items-center justify-center rounded-b-lg rounded-t-[26px] border-2 pt-2 active:opacity-70"
          >
            <Text maxFontSizeMultiplier={1.2} className="font-medium text-fine text-foreground">
              {name.slice(0, 3)}
            </Text>
            <Text
              maxFontSizeMultiplier={1.2}
              className="font-display text-[18px] leading-[22px] text-foreground"
            >
              {dayOfMonth(addDays(week, i))}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type MealTileProps = {
  place: PlannedPlace;
  week: string;
  past: boolean;
  names: Names;
  notes: Notes | null;
  warning: string | null;
  hasPicks: boolean;
};

function MealTile({ place, week, past, names, notes, warning, hasPicks }: MealTileProps) {
  const { meal, off, slot, weekday } = place;
  const instead = off ? describeOff(off, past) : null;
  const text = instead
    ? {
        title: instead.title,
        other: '',
        detail: [slot.name, instead.detail?.toLowerCase()].filter(Boolean).join(', '),
      }
    : meal
      ? describeMeal(meal, names)
      : null;
  const unpicked = !text && !hasPicks;
  const time = formatTime(slot.minuteOfDay);
  const said = [
    warning,
    notes?.eats && `For ${notes.eats}`,
    ...(notes?.others ?? []),
    ...(notes?.allergies ?? []),
  ].filter(Boolean);
  const open = () =>
    router.push({
      pathname: '/edit-meal',
      params: { week, day: String(weekday), slot: slot.id },
    });

  return (
    <Tile
      accessibilityLabel={`${slot.name}, ${time}, ${text ? `${[text.title, text.other, text.detail].filter(Boolean).join(', ')}` : 'nothing planned'}${said.map((s) => `. ${s}`).join('')}`}
      accessibilityHint="Changes this meal"
      onPress={open}
      className="gap-1.5 py-2 pl-2.5 pr-3.5"
    >
      <View className="flex-row items-center gap-3">
        {meal ? (
          <MealPlate meal={meal} size={54} />
        ) : off ? (
          <OffPlate size={54} />
        ) : (
          <View className="h-[54px] w-[54px] rounded-full border-2 border-dashed border-faint" />
        )}
        <Lines
          title={text?.title ?? slot.name}
          quiet={Boolean(off)}
          lines={[
            text?.other,
            text?.detail ?? (unpicked ? 'No dishes picked yet' : 'Tap to choose'),
            warning,
          ]}
        />
        <Text className="text-sub text-muted">{time}</Text>
      </View>
      {notes && <MealNotes notes={notes} />}
    </Tile>
  );
}
