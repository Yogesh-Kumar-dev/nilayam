import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { mondayOf, WEEKDAYS } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { getDiet } from '@/shared/profile/diet';
import { Pill } from '@/shared/ui/pill';
import { goBack, ScreenHeader } from '@/shared/ui/screen-header';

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
  { label: 'Rice', ids: ['rice'] },
  { label: 'Roti', ids: ['roti'] },
  { label: 'Both', ids: ['rice', 'roti'] },
];
const sameIds = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id) => b.includes(id));

export function EditMealScreen({ week, weekday, slotId }: Props) {
  const db = useDb();
  const insets = useSafeAreaInsets();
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

  // What is planned now stays in the list even if it is no longer a pick.
  const planned = place.meal && mealKey(place.meal);
  const extraCard = all.find((c) => keyOf(c) === planned && !picks.some((p) => keyOf(p) === planned));
  const choices = extraCard ? [extraCard, ...picks] : picks;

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

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader title={`${day} ${slotName}`} />
      <ScrollView className="flex-1">
        <View className="items-center px-4 pb-5 pt-2">
          {meal ? (
            <MealPlate meal={meal} size={132} />
          ) : (
            <View className="h-[132px] w-[132px] rounded-full border border-dashed border-outline" />
          )}
          <Text className="mt-3 text-title font-semibold text-foreground">
            {text?.title ?? 'Nothing planned'}
          </Text>
          <Text className="text-center text-body text-muted">
            {text?.detail ?? 'Choose from your picks'}
          </Text>
          {warning && <Text className="text-center text-meta text-muted">{warning}</Text>}
        </View>

        {meal?.mainId && (
          <Group label="Have it with">
            {bases.map(({ label, ids }) => (
              <Pill
                key={label}
                label={label}
                size="small"
                filled={sameIds(meal.dishIds, ids)}
                accessibilityRole="radio"
                accessibilityState={{ checked: sameIds(meal.dishIds, ids) }}
                onPress={() => setBases(ids)}
              />
            ))}
          </Group>
        )}
        {extras.length > 0 && (
          <Group label="Extras">
            {extras.map(({ id, name }) => {
              const on = meal?.extraIds.includes(id) ?? false;
              return (
                <Pill
                  key={id}
                  label={name}
                  size="small"
                  filled={on}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => toggleExtra(id)}
                />
              );
            })}
          </Group>
        )}

        <View className="flex-row items-center justify-between border-t border-line px-4 py-3">
          <Text className="text-body font-semibold text-foreground">Swap for</Text>
          <Pill
            label="Pick more"
            accessibilityLabel={`Pick more ${mealLabels[mealType].toLowerCase()} dishes`}
            size="small"
            onPress={() => router.push({ pathname: '/deck/[meal]', params: { meal: mealType } })}
          />
        </View>
        {choices.map((choice) => {
          const on = keyOf(choice) === key;
          return (
            <Pressable
              key={keyOf(choice)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => !on && setMeal(mealFromCard(choice))}
              className="flex-row items-center gap-3 border-t border-line px-4 py-3 active:opacity-60"
            >
              <CardPlate card={choice} size={44} />
              <Text className="flex-1 text-body text-foreground">{choice.name}</Text>
              <View
                className={`h-6 w-6 items-center justify-center rounded-full border-2 ${
                  on ? 'border-foreground' : 'border-outline'
                }`}
              >
                {on && <View className="h-3 w-3 rounded-full bg-foreground" />}
              </View>
            </Pressable>
          );
        })}
        <View className="border-t border-line" />
      </ScrollView>

      <View
        className="gap-3 border-t border-line px-4 pt-3"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        {repeats && (
          <View accessibilityRole="radiogroup" accessibilityLabel="Change it for" className="flex-row gap-2">
            {(
              [
                ['week', week === mondayOf(today) ? 'Just this week' : 'Just next week'],
                ['every', `Every ${day}`],
              ] as const
            ).map(([value, label]) => (
              <Pill
                key={value}
                label={label}
                size="small"
                className="flex-1"
                filled={scope === value}
                accessibilityRole="radio"
                accessibilityState={{ checked: scope === value }}
                onPress={() => setScope(value)}
              />
            ))}
          </View>
        )}
        <Pill label={`Save ${slotName}`} filled disabled={!meal} onPress={save} />
      </View>
    </View>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="px-4 pb-5">
      <Text className="mb-2 text-body font-semibold text-foreground">{label}</Text>
      <View className="flex-row flex-wrap gap-2">{children}</View>
    </View>
  );
}
