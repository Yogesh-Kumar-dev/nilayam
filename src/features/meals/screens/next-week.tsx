import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatDay, formatTime, WEEKDAYS } from '@/shared/lib/dates';
import { getDiet } from '@/shared/profile/diet';
import { useRoom } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';
import { ToggleRow } from '@/shared/ui/toggle';

import { BetterTile } from '../components/better-tile';
import { KeepInMind } from '../components/keep-in-mind';
import { MealPlate } from '../components/meal-plate';
import { OffPlate } from '../components/off-plate';
import { StartWeek } from '../components/start-week';
import { WeekTitle } from '../components/week-title';
import { describeOff } from '../labels';
import { canFill, countPicks } from '../plan/counts';
import { describeMeal, getNames } from '../plan/describe';
import {
  copyLastWeek,
  fillGaps,
  getBetterMeals,
  isLeft,
  getChanges,
  getWeek,
  hasUsual,
  isChanged,
  planWeek,
  resetWeek,
  setKept,
  startEmpty,
} from '../plan/plans';
import { getSlots } from '../plan/slots';
import { choicesAt, getNotes, getTable } from '../table';

export function NextWeek({ week, onBack }: { week: string; onBack: () => void }) {
  const db = useDb();
  const { accent, tint } = useRoom();
  const { diet, table, better, names, slots, plan, places, changes, usual } = useQuery((d) => {
    const current = getDiet(d);
    // Read once and shared, as it looks at every dish and answer.
    const atHome = getTable(d, current);
    const found = getBetterMeals(d, week, current, 0, atHome);
    return {
      diet: current,
      table: atHome,
      better: isLeft(d, week, found) ? [] : found,
      names: getNames(d),
      slots: getSlots(d).filter((s) => s.enabled),
      ...getWeek(d, week, current, atHome),
      changes: getChanges(d, week, current, atHome),
      usual: hasUsual(d, week),
    };
  });
  const picks = table.cards;
  const allergies = places.flatMap((p) =>
    p.meal
      ? getNotes(table, p.meal, p.mealType).allergies.map(
          (note) => `${WEEKDAYS[p.weekday]} ${p.slot.name.toLowerCase()}: ${note}`,
        )
      : [],
  );
  const special = plan?.startsOn === week;
  const open = places.filter((p) => !p.meal && !p.off).length;

  const title = (
    <WeekTitle title="Next week" week={week} onBefore={onBack} />
  );
  if (!plan) {
    return (
      <>
        {title}
        <StartWeek
          counts={countPicks(places, picks)}
          table={table}
          fillLabel="Fill next week"
          onFill={() => planWeek(db, week, diet)}
          onChoose={() => startEmpty(db, week)}
          onCopy={() => copyLastWeek(db, week)}
        />
      </>
    );
  }
  return (
    <>
      {title}
      <Text className="text-body text-muted">
        {!usual && open > 0
          ? `${open} ${open === 1 ? 'meal' : 'meals'} still to choose. Tap one.`
          : !usual
            ? 'Tap a meal to change it.'
            : changes.size === 0
          ? 'Same as your usual week. Tap a meal to change it.'
          : `${changes.size} ${changes.size === 1 ? 'meal is' : 'meals are'} different from your usual week.`}
      </Text>

      <View className="flex-row pr-1.5">
        <View className="w-11" />
        {slots.map((slot) => (
          <Text
            key={slot.id}
            numberOfLines={1}
            maxFontSizeMultiplier={1.1}
            className="flex-1 text-center text-fine text-muted"
          >
            {slot.mealType === 'snack'
              ? formatTime(slot.minuteOfDay).replace(':00', '')
              : slot.name}
          </Text>
        ))}
      </View>
      <View className="gap-1.5">
        {WEEKDAYS.map((name, weekday) => (
          <View
            key={name}
            style={{ backgroundColor: tint }}
            className="flex-row items-center rounded-2xl py-0.5 pr-1.5"
          >
            <Text
              maxFontSizeMultiplier={1.1}
              className="w-11 pl-3 font-semibold text-meta text-foreground"
            >
              {name.slice(0, 3)}
            </Text>
            {slots.map((slot) => {
              const place = places.find((p) => p.weekday === weekday && p.slotId === slot.id);
              if (!place) return <View key={slot.id} className="flex-1" />;
              const text = place.meal && describeMeal(place.meal, names);
              const instead = place.off && describeOff(place.off);
              // Without a usual week there is nothing to differ from.
              const changed = usual && isChanged(changes, place);
              return (
                <Pressable
                  key={slot.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${name} ${slot.name.toLowerCase()}: ${
                    text
                      ? `${[text.title, text.other, text.detail.toLowerCase()].filter(Boolean).join(', ')}`
                      : instead
                        ? [instead.title, instead.detail].filter(Boolean).join(', ').toLowerCase()
                        : 'nothing planned'
                  }${place.sameAsLunch ? ', same as lunch' : ''}${changed ? ', changed' : ''}`}
                  onPress={() =>
                    router.push({
                      pathname: '/edit-meal',
                      params: { week, day: String(weekday), slot: slot.id },
                    })
                  }
                  className="h-[50px] flex-1 items-center justify-center active:opacity-60"
                >
                  <View
                    style={changed ? { backgroundColor: accent } : undefined}
                    className="rounded-b-lg rounded-t-3xl p-1"
                  >
                    {place.meal ? (
                      <MealPlate meal={place.meal} size={slots.length > 6 ? 28 : 38} />
                    ) : place.off ? (
                      <OffPlate size={slots.length > 6 ? 28 : 38} />
                    ) : (
                      <View className="h-8 w-8 rounded-full border-2 border-dashed border-faint" />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <KeepInMind table={table} />
      {allergies.map((note) => (
        <Text key={note} className="px-1 font-semibold text-sub text-alert">
          {note}
        </Text>
      ))}

      {special && (
        <ToggleRow
          label="Make this my weekly plan"
          detail={
            plan.repeats ? `Repeats from ${formatDay(week)}` : usual ? 'Just next week, then back to usual' : 'Just next week'
          }
          value={plan.repeats}
          onChange={(keep) => setKept(db, week, keep)}
        />
      )}
      {better.length > 0 && <BetterTile week={week} better={better} />}
      {canFill(places, choicesAt(table)) && (
        <Button label="Fill the empty meals" main onPress={() => fillGaps(db, week, diet)} />
      )}
      <Button label="Mix up next week" onPress={() => planWeek(db, week, diet)} />
      {special && <Button label={usual ? 'Undo all changes' : 'Start again'} onPress={() => resetWeek(db, week)} />}
    </>
  );
}
