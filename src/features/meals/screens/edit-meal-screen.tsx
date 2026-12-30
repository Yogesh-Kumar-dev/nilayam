import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { mondayOf, WEEKDAYS } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { getDiet } from '@/shared/profile/diet';
import { rooms } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { Choices, Section, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';

import { CardPlate } from '../components/meal-row';
import { MealPlate } from '../components/meal-plate';
import { mealLabels, warningText } from '../labels';
import { describeMeal, getNames } from '../plan/describe';
import { mealFromCard, mealKey, type Meal } from '../plan/fill';
import { getWeek, isRepeating, saveMeal, type Scope } from '../plan/plans';
import { getPicks } from '../preferences';
import { getBaseExtras, getMealCards, type CardOption, type MealCard } from '../queries';
import { getSuitability } from '../suitability';

type Props = { week: string; weekday: number; slotId: string };

const BASES = [
  { value: 'rice', label: 'Rice', ids: ['rice'] },
  { value: 'roti', label: 'Roti', ids: ['roti'] },
  { value: 'both', label: 'Both', ids: ['rice', 'roti'] },
];
const sameIds = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id) => b.includes(id));

export function EditMealScreen({ week, weekday, slotId }: Props) {
  const db = useDb();
  const { width } = useWindowDimensions();
  const today = useToday();
  const { place, picks, all, names, baseExtras, bases, suitability, repeats } = useQuery((d) => {
    const diet = getDiet(d);
    const fits = getSuitability(d, diet);
    const found = getWeek(d, week, diet).places.find(
      (p) => p.weekday === weekday && p.slotId === slotId,
    );
    return {
      place: found,
      picks: found ? getPicks(d, diet)[found.mealType] : [],
      all: found ? fits.cards(getMealCards(d, found.mealType)) : [],
      names: getNames(d),
      baseExtras: getBaseExtras(d).filter((e) => fits.allows('pairing', e.id)),
      bases: BASES.filter((b) => b.ids.every((id) => fits.allows('dish', id))),
      suitability: fits,
      repeats: isRepeating(d, week),
    };
  });
  const [meal, setMeal] = useState<Meal | null>(place?.meal ?? null);
  const [scope, setScope] = useState<Scope>('week');
  if (!place) return <Redirect href="/" />;

  const { mealType, slot } = place;
  const slotName = mealType === 'snack' ? `${slot.name.toLowerCase()} snack` : mealType;
  const day = WEEKDAYS[weekday];
  const key = meal && mealKey(meal);
  const keyOf = (c: MealCard) => `${c.kind}:${c.id}`;

  // What is planned now comes first, even if it is no longer a pick.
  const planned = place.meal && mealKey(place.meal);
  const now = all.find((c) => keyOf(c) === planned);
  const choices = now ? [now, ...picks.filter((p) => keyOf(p) !== planned)] : picks;

  const card = all.find((c) => keyOf(c) === key);
  const extras: CardOption[] = !meal
    ? []
    : meal.mainId
      ? baseExtras.filter((e) => e.baseIds.some((id) => meal.dishIds.includes(id)))
      : (card?.options ?? []);
  const text = meal && describeMeal(meal, names);
  const warning = meal && warningText(suitability.warnings(meal));

  const setBases = (ids: string[]) =>
    setMeal(
      (m) =>
        m && {
          ...m,
          dishIds: ids,
          extraIds: m.extraIds.filter((id) =>
            baseExtras.some((e) => e.id === id && e.baseIds.some((b) => ids.includes(b))),
          ),
        },
    );
  const toggleExtra = (id: string) =>
    setMeal(
      (m) =>
        m && {
          ...m,
          extraIds: m.extraIds.includes(id)
            ? m.extraIds.filter((e) => e !== id)
            : [...m.extraIds, id],
        },
    );
  const save = () => {
    if (!meal) return;
    saveMeal(db, { week, weekday, slotId, meal, scope });
    goBack();
  };

  // Three fit side by side. With more, the next one peeks in to show there are others.
  const choiceWidth = (width - 32 - 16) / 3 - (choices.length > 3 ? 12 : 0);

  return (
    <TaskScreen
      room="meals"
      title={`${day} ${slotName}`}
      wall={
        <View className="flex-row items-center gap-4 px-5 pb-[18px] pt-1">
          {meal ? (
            <MealPlate meal={meal} size={116} />
          ) : (
            <View className="h-[116px] w-[116px] rounded-full border-2 border-dashed border-foreground" />
          )}
          <View className="flex-1">
            <Text accessibilityRole="header" className="font-display text-name text-foreground">
              {text?.title ?? 'Nothing planned'}
            </Text>
            <Text className="text-body text-foreground">
              {text?.detail ?? 'Choose from your picks'}
            </Text>
            {warning && <Text className="text-sub text-foreground">{warning}</Text>}
          </View>
        </View>
      }
      footer={<Button label={`Save ${slotName}`} main disabled={!meal} onPress={save} />}
    >
      {meal?.mainId && (
        <Section label="Have it with">
          <Choices
            label="Have it with"
            options={bases}
            value={bases.find((b) => sameIds(meal.dishIds, b.ids))?.value ?? null}
            onChange={(value) => setBases(BASES.find((b) => b.value === value)?.ids ?? [])}
            wide
          />
        </Section>
      )}
      {extras.length > 0 && (
        <Section label="Extras">
          <Wrap>
            {extras.map(({ id, name }) => (
              <Chip
                key={id}
                label={name}
                on={meal?.extraIds.includes(id) ?? false}
                role="checkbox"
                onPress={() => toggleExtra(id)}
              />
            ))}
          </Wrap>
        </Section>
      )}

      <Section
        label="Swap for"
        action={
          <Button
            label="Pick more"
            accessibilityLabel={`Pick more ${mealLabels[mealType].toLowerCase()} dishes`}
            size="small"
            onPress={() => router.push({ pathname: '/deck/[meal]', params: { meal: mealType } })}
          />
        }
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          accessibilityRole="radiogroup"
          accessibilityLabel="Swap for"
          className="-mx-4"
          contentContainerClassName="gap-2 px-4"
        >
          {choices.map((choice) => {
            const on = keyOf(choice) === key;
            return (
              <Pressable
                key={keyOf(choice)}
                accessibilityRole="radio"
                accessibilityLabel={choice.name}
                accessibilityState={{ checked: on }}
                onPress={() => !on && setMeal(mealFromCard(choice))}
                style={{
                  width: choiceWidth,
                  backgroundColor: on ? rooms.meals.accent : rooms.meals.tint,
                }}
                className="items-center gap-2 rounded-b-[14px] rounded-t-[60px] px-1 pb-2.5 pt-3.5 active:opacity-70"
              >
                <CardPlate card={choice} size={68} />
                <Text className="text-center font-semibold text-sub text-foreground">
                  {choice.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </Section>

      {repeats && (
        <Section label="Change it for">
          <Choices
            label="Change it for"
            options={[
              { value: 'week', label: week === mondayOf(today) ? 'Just this week' : 'Just next week' },
              { value: 'every', label: `Every ${day}` },
            ]}
            value={scope}
            onChange={setScope}
            wide
          />
        </Section>
      )}
    </TaskScreen>
  );
}
