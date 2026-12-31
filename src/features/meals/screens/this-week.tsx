import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { addDays, dayOfMonth, formatTime, mondayOf, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { getDiet } from '@/shared/profile/diet';
import { useRoom } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';
import { ToggleRow } from '@/shared/ui/toggle';

import { MealNotes } from '../components/meal-notes';
import { MealPlate } from '../components/meal-plate';
import { StartWeek } from '../components/start-week';
import { WeekTitle } from '../components/week-title';
import { canFill, countPicks } from '../plan/counts';
import { describeMeal, getNames, type Names } from '../plan/describe';
import {
  copyLastWeek,
  fillGaps,
  getWeek,
  isRepeating,
  planWeek,
  setRepeating,
  type PlannedPlace,
} from '../plan/plans';
import { warningText } from '../labels';
import { getSuitability } from '../suitability';
import { getNotes, getTable, type Notes } from '../table';

export function ThisWeek({ today, onNext }: { today: string; onNext: () => void }) {
  const db = useDb();
  const week = mondayOf(today);
  const [day, setDay] = useState(weekdayOf(today));
  const { diet, table, names, suitability, plan, places, repeats, hadLastWeek } = useQuery((d) => {
    const current = getDiet(d);
    return {
      diet: current,
      table: getTable(d, current),
      names: getNames(d),
      suitability: getSuitability(d, current),
      ...getWeek(d, week, current),
      repeats: isRepeating(d, week),
      hadLastWeek: getWeek(d, addDays(week, -7), current).plan !== null,
    };
  });
  const picks = table.cards;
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
      {meals.map((place) => (
        <MealTile
          key={place.slotId}
          place={place}
          week={week}
          names={names}
          notes={place.meal && getNotes(table, place.meal, place.mealType)}
          warning={place.meal && warningText(suitability.warnings(place.meal))}
          hasPicks={picks[place.mealType].length > 0}
        />
      ))}
      {meals.length === 0 && (
        <Text className="px-6 py-8 text-center text-body text-muted">
          No meal times on {WEEKDAYS[day]}.
        </Text>
      )}
      {canFill(places, picks) && (
        <Button label="Fill the empty meals" main onPress={() => fillGaps(db, week, diet)} />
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
  names: Names;
  notes: Notes | null;
  warning: string | null;
  hasPicks: boolean;
};

function MealTile({ place, week, names, notes, warning, hasPicks }: MealTileProps) {
  const { meal, slot, weekday, mealType } = place;
  const text = meal ? describeMeal(meal, names) : null;
  const pickFirst = !meal && !hasPicks;
  const time = formatTime(slot.minuteOfDay);
  const said = [
    warning,
    notes?.eats && `For ${notes.eats}`,
    ...(notes?.others ?? []),
    ...(notes?.allergies ?? []),
  ].filter(Boolean);
  const open = () =>
    pickFirst
      ? router.push({ pathname: '/deck/[meal]', params: { meal: mealType } })
      : router.push({
          pathname: '/edit-meal',
          params: { week, day: String(weekday), slot: slot.id },
        });

  return (
    <Tile
      accessibilityLabel={`${slot.name}, ${time}, ${text ? `${[text.title, text.other, text.detail].filter(Boolean).join(', ')}` : 'nothing planned'}${said.map((s) => `. ${s}`).join('')}`}
      accessibilityHint={pickFirst ? 'Opens dishes to pick from' : 'Changes this meal'}
      onPress={open}
      className="gap-1.5 py-2 pl-2.5 pr-3.5"
    >
      <View className="flex-row items-center gap-3">
        {meal ? (
          <MealPlate meal={meal} size={54} />
        ) : (
          <View className="h-[54px] w-[54px] rounded-full border-2 border-dashed border-faint" />
        )}
        <Lines
          title={text?.title ?? slot.name}
          lines={[
            text?.other,
            text?.detail ?? (pickFirst ? 'Pick some dishes first' : 'Tap to choose'),
            warning,
          ]}
        />
        <Text className="text-sub text-muted">{time}</Text>
      </View>
      {notes && <MealNotes notes={notes} />}
    </Tile>
  );
}
