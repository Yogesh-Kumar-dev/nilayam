import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { addDays, formatDay, formatTime, formatWeek, mondayOf, WEEKDAYS } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { getDiet } from '@/shared/profile/diet';
import { Pill } from '@/shared/ui/pill';
import { ScreenHeader } from '@/shared/ui/screen-header';
import { Toggle } from '@/shared/ui/toggle';

import { MealPlate } from '../components/meal-plate';
import { StartWeek } from '../components/start-week';
import { canFill, countPicks } from '../plan/counts';
import { describeMeal, getNames } from '../plan/describe';
import {
  copyLastWeek,
  fillGaps,
  getChanges,
  getWeek,
  isChanged,
  planWeek,
  resetWeek,
  setKept,
} from '../plan/plans';
import { getSlots } from '../plan/slots';
import { getPicks } from '../preferences';

export function NextWeekScreen() {
  const week = addDays(mondayOf(useToday()), 7);
  return <NextWeek key={week} week={week} />;
}

function NextWeek({ week }: { week: string }) {
  const db = useDb();
  const insets = useSafeAreaInsets();
  const { diet, picks, names, slots, plan, places, changes } = useQuery((d) => {
    const current = getDiet(d);
    return {
      diet: current,
      picks: getPicks(d, current),
      names: getNames(d),
      slots: getSlots(d).filter((s) => s.enabled),
      ...getWeek(d, week, current),
      changes: getChanges(d, week, current),
    };
  });
  const special = plan?.startsOn === week;

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader title="Next week" subtitle={formatWeek(week)} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        {!plan ? (
          <StartWeek
            counts={countPicks(places, picks)}
            fillLabel="Fill next week"
            onFill={() => planWeek(db, week, diet)}
            onCopy={() => copyLastWeek(db, week)}
          />
        ) : (
          <>
            <Text className="px-4 pb-4 pt-2 text-center text-body text-muted">
              {changes.size === 0
                ? 'Same as your usual week. Tap a meal to change it.'
                : `${changes.size} ${changes.size === 1 ? 'meal is' : 'meals are'} different from your usual week.`}
            </Text>

            <View className="flex-row border-t border-line px-2 py-2">
              <View className="w-10" />
              {slots.map((slot) => (
                <Text
                  key={slot.id}
                  numberOfLines={1}
                  className="flex-1 text-center text-fine text-muted"
                >
                  {slot.mealType === 'snack'
                    ? formatTime(slot.minuteOfDay).replace(':00', '')
                    : slot.name}
                </Text>
              ))}
            </View>
            {WEEKDAYS.map((name, weekday) => (
              <View key={name} className="flex-row items-center border-t border-line px-2 py-1">
                <Text className="w-10 pl-2 text-meta text-muted">{name.slice(0, 3)}</Text>
                {slots.map((slot) => {
                  const place = places.find((p) => p.weekday === weekday && p.slotId === slot.id);
                  if (!place) return <View key={slot.id} className="flex-1" />;
                  const text = place.meal && describeMeal(place.meal, names);
                  const changed = isChanged(changes, place);
                  return (
                    <Pressable
                      key={slot.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${name} ${slot.name.toLowerCase()}: ${
                        text ? `${text.title}, ${text.detail.toLowerCase()}` : 'nothing planned'
                      }${changed ? ', changed' : ''}`}
                      onPress={() =>
                        router.push({
                          pathname: '/edit-meal',
                          params: { week, day: String(weekday), slot: slot.id },
                        })
                      }
                      className="h-12 flex-1 items-center justify-center active:opacity-60"
                    >
                      <View
                        className={`rounded-full border-2 p-0.5 ${
                          changed ? 'border-foreground' : 'border-transparent'
                        }`}
                      >
                        {place.meal ? (
                          <MealPlate meal={place.meal} size={slots.length > 6 ? 28 : 36} />
                        ) : (
                          <View className="h-7 w-7 rounded-full border border-dashed border-outline" />
                        )}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}

            {special && (
              <View className="flex-row items-center gap-3 border-t border-line p-4">
                <View className="flex-1">
                  <Text className="text-body font-semibold text-foreground">
                    Make this my weekly plan
                  </Text>
                  <Text className="text-body text-muted">
                    {plan.repeats
                      ? `Repeats from ${formatDay(week)}`
                      : 'Just next week, then back to usual'}
                  </Text>
                </View>
                <Toggle
                  label="Make this my weekly plan"
                  value={plan.repeats}
                  onChange={(keep) => setKept(db, week, keep)}
                />
              </View>
            )}
            <View className="gap-3 border-t border-line p-4">
              {canFill(places, picks) && (
                <Pill label="Fill empty meals" filled onPress={() => fillGaps(db, week, diet)} />
              )}
              <Pill label="Mix up next week" onPress={() => planWeek(db, week, diet)} />
              {special && <Pill label="Undo all changes" onPress={() => resetWeek(db, week)} />}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
