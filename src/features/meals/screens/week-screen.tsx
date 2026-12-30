import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import {
  addDays,
  dayOfMonth,
  formatTime,
  formatWeek,
  mondayOf,
  WEEKDAYS,
  weekdayOf,
} from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { getDiet } from '@/shared/profile/diet';
import { colors } from '@/shared/theme/colors';
import { Icon } from '@/shared/ui/icon';
import { Pill } from '@/shared/ui/pill';
import { Toggle } from '@/shared/ui/toggle';

import { MealPlate } from '../components/meal-plate';
import { StartWeek } from '../components/start-week';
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
import { getPicks } from '../preferences';

export function WeekScreen() {
  const today = useToday();
  // A new day starts the screen again on that day.
  return <ThisWeek key={today} today={today} />;
}

function ThisWeek({ today }: { today: string }) {
  const db = useDb();
  const insets = useSafeAreaInsets();
  const week = mondayOf(today);
  const [day, setDay] = useState(weekdayOf(today));
  const { diet, picks, names, plan, places, repeats, hadLastWeek } = useQuery((d) => {
    const current = getDiet(d);
    return {
      diet: current,
      picks: getPicks(d, current),
      names: getNames(d),
      ...getWeek(d, week, current),
      repeats: isRepeating(d, week),
      hadLastWeek: getWeek(d, addDays(week, -7), current).plan !== null,
    };
  });
  const meals = places.filter((p) => p.weekday === day);

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center justify-between px-4 pb-4 pt-5">
        <View>
          <Text accessibilityRole="header" className="text-heading font-semibold text-foreground">
            {plan ? 'This week' : 'Plan your week'}
          </Text>
          <Text className="text-body text-muted">{formatWeek(week)}</Text>
        </View>
        {plan && <Pill label="Next week" size="small" onPress={() => router.push('/next-week')} />}
      </View>

      {plan ? (
        <>
          <DayPicker week={week} today={weekdayOf(today)} value={day} onChange={setDay} />
          <ScrollView className="flex-1" contentContainerClassName="pb-6">
            {meals.map((place, i) => (
              <ThreadRow
                key={place.slotId}
                place={place}
                week={week}
                names={names}
                last={i === meals.length - 1}
                hasPicks={picks[place.mealType].length > 0}
              />
            ))}
            {meals.length === 0 && (
              <Text className="px-8 py-12 text-center text-body text-muted">
                No meal times on {WEEKDAYS[day]}.
              </Text>
            )}
            {canFill(places, picks) && (
              <View className="border-t border-line p-4">
                <Text className="mb-3 text-body text-muted">Some meals this week are empty.</Text>
                <Pill
                  label="Fill them from my picks"
                  filled
                  onPress={() => fillGaps(db, week, diet)}
                />
              </View>
            )}
            <View className="flex-row items-center gap-3 border-y border-line p-4">
              <View className="flex-1">
                <Text className="text-body font-semibold text-foreground">Repeat every week</Text>
                <Text className="text-body text-muted">
                  {!repeats
                    ? 'Next week starts empty'
                    : plan.repeats
                      ? 'Same meals until you change them'
                      : 'Changes made just for this week don’t repeat'}
                </Text>
              </View>
              <Toggle
                label="Repeat every week"
                value={repeats}
                onChange={(on) => setRepeating(db, week, on)}
              />
            </View>
          </ScrollView>
        </>
      ) : (
        <ScrollView className="flex-1">
          <StartWeek
            counts={countPicks(places, picks)}
            fillLabel="Fill my week"
            onFill={() => planWeek(db, week, diet)}
            onCopy={hadLastWeek ? () => copyLastWeek(db, week) : undefined}
          />
        </ScrollView>
      )}
    </View>
  );
}

type DayPickerProps = {
  week: string;
  today: number;
  value: number;
  onChange: (weekday: number) => void;
};

function DayPicker({ week, today, value, onChange }: DayPickerProps) {
  return (
    <View accessibilityRole="tablist" className="flex-row gap-1 px-3 pb-3">
      {WEEKDAYS.map((name, i) => {
        const selected = i === value;
        return (
          <Pressable
            key={name}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={`${name}${i === today ? ', today' : ''}`}
            onPress={() => onChange(i)}
            className={`h-14 flex-1 items-center justify-center rounded-2xl border active:opacity-80 ${
              selected
                ? 'border-foreground bg-foreground'
                : i === today
                  ? 'border-outline'
                  : 'border-transparent'
            }`}
          >
            <Text className={`text-meta ${selected ? 'text-background' : 'text-muted'}`}>
              {name.slice(0, 3)}
            </Text>
            <Text
              className={`text-body font-semibold ${selected ? 'text-background' : 'text-foreground'}`}
            >
              {dayOfMonth(addDays(week, i))}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type ThreadRowProps = {
  place: PlannedPlace;
  week: string;
  names: Names;
  last: boolean;
  hasPicks: boolean;
};

/** One meal in the day's thread, joined to the next by a line. */
function ThreadRow({ place, week, names, last, hasPicks }: ThreadRowProps) {
  const { meal, slot, weekday, mealType } = place;
  const text = meal ? describeMeal(meal, names) : null;
  const pickFirst = !meal && !hasPicks;
  const open = () =>
    pickFirst
      ? router.push({ pathname: '/deck/[meal]', params: { meal: mealType } })
      : router.push({
          pathname: '/edit-meal',
          params: { week, day: String(weekday), slot: slot.id },
        });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={pickFirst ? 'Opens dishes to pick from' : 'Changes this meal'}
      onPress={open}
      className="flex-row gap-3 px-4 pt-3 active:opacity-60"
    >
      <View className="items-center">
        {meal ? (
          <MealPlate meal={meal} size={52} />
        ) : (
          <View className="h-[52px] w-[52px] rounded-full border border-dashed border-outline" />
        )}
        <View className={`mt-2 w-0.5 flex-1 rounded-full ${last ? '' : 'bg-line'}`} />
      </View>
      <View className="flex-1 pb-5">
        <Text className="text-meta text-muted">
          {slot.name}, {formatTime(slot.minuteOfDay)}
        </Text>
        <Text className="text-body font-semibold text-foreground">
          {text?.title ?? 'Nothing planned'}
        </Text>
        <Text className={`text-body ${text ? 'text-foreground' : 'text-muted'}`}>
          {text?.detail ?? (pickFirst ? 'Pick some dishes first' : 'Tap to choose')}
        </Text>
      </View>
      <View className="h-[52px] justify-center">
        <Icon name="forward" size={18} color={colors.muted} />
      </View>
    </Pressable>
  );
}
