import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { addDays, mondayOf, WEEKDAYS } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { getDiet } from '@/shared/profile/diet';
import { rooms } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { Choices, Section, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';

import { AtTheTable } from '../components/at-the-table';
import { CardPlate } from '../components/meal-row';
import { MealPlate } from '../components/meal-plate';
import { CHAARU } from '../constants';
import { mealLabels, warningText } from '../labels';
import { describeMeal, getNames } from '../plan/describe';
import { mealFromCard, mealKey, toggleBase, type Meal, type PlanCard } from '../plan/fill';
import { getWeek, isRepeating, saveMeal, type Scope } from '../plan/plans';
import { getBaseExtras, getMealCards, type CardOption, type MealCard } from '../queries';
import { getSuitability } from '../suitability';
import { getNotes, getTable, joinNames } from '../table';
import { getTiffins } from '../tiffin';

type Props = { week: string; weekday: number; slotId: string };

const BASES = ['rice', 'roti'];

const keyOf = (c: MealCard) => `${c.kind}:${c.id}`;
const BESIDE_RICE: readonly string[] = [CHAARU, 'avakaya'];
const notForText = ({ against = [] }: PlanCard) =>
  against.length > 0 ? `Not for ${joinNames(against).replace(/^You\b/, 'you')}` : null;

export function EditMealScreen({ week, weekday, slotId }: Props) {
  const db = useDb();
  const today = useToday();
  const { place, table, all, names, baseExtras, bases, suitability, repeats } = useQuery((d) => {
    const diet = getDiet(d);
    const atHome = getTable(d, diet);
    const { fits } = atHome;
    const found = getWeek(d, week, diet, atHome).places.find(
      (p) => p.weekday === weekday && p.slotId === slotId,
    );
    return {
      place: found,
      table: atHome,
      all: found
        ? fits.cards([
            ...getMealCards(d, found.mealType),
            ...(found.mealType === 'dinner' ? getTiffins(d) : []),
          ])
        : [],
      names: getNames(d),
      baseExtras: getBaseExtras(d).filter((e) => fits.allows('pairing', e.id)),
      bases: BASES.filter((id) => fits.allows('dish', id)),
      suitability: getSuitability(d, diet),
      repeats: isRepeating(d, week),
    };
  });
  const [meal, setMeal] = useState<Meal | null>(place?.meal ?? null);
  const [scope, setScope] = useState<Scope>('week');
  if (!place) return <Redirect href="/" />;

  const { mealType, slot } = place;
  // Already eaten, so this only puts down what it was.
  const past = addDays(week, weekday) < today;
  const picks = table.cards[mealType];
  const slotName = slot.name.toLowerCase();
  const day = WEEKDAYS[weekday];
  const key = meal && mealKey(meal);

  // What is planned now comes first, even if it is no longer a pick.
  const planned = place.meal && mealKey(place.meal);
  const now = picks.find((c) => keyOf(c) === planned) ?? all.find((c) => keyOf(c) === planned);
  const choices: PlanCard[] = now ? [now, ...picks.filter((p) => keyOf(p) !== planned)] : picks;

  const tiffins =
    mealType === 'dinner' && !table.allTiffin
      ? table.tiffins.filter((c) => keyOf(c) !== planned)
      : [];

  const card = all.find((c) => keyOf(c) === key);
  const extras: CardOption[] = !meal
    ? []
    : meal.mainId
      ? baseExtras.filter((e) => e.baseIds.some((id) => meal.dishIds.includes(id)))
      : (card?.options ?? []);
  const text = meal && describeMeal(meal, names);
  const warning = meal && warningText(suitability.warnings(meal));

  const notes = meal && getNotes(table, meal, mealType);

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
            {text?.other ? (
              <Text className="font-semibold text-title text-foreground">{text.other}</Text>
            ) : null}
            <Text className="text-body text-foreground">
              {text?.detail ?? (past ? 'What did you have?' : 'Choose from your picks')}
            </Text>
            {warning && <Text className="text-sub text-foreground">{warning}</Text>}
          </View>
        </View>
      }
      footer={<Button label={`Save ${slotName}`} main disabled={!meal} onPress={save} />}
    >
      {meal?.mainId && (
        <Section label="Have it with">
          <Wrap>
            {bases.map((id) => (
              <Chip
                key={id}
                label={names.dishes.get(id)?.name ?? id}
                under={names.dishes.get(id)?.other}
                on={meal.dishIds.includes(id)}
                role="checkbox"
                onPress={() => setBases(toggleBase(meal.dishIds, id))}
              />
            ))}
          </Wrap>
        </Section>
      )}
      {extras.length > 0 && (
        <Section label="Extras">
          <Wrap>
            {extras.map(({ id, name, other }) => (
              <Chip
                key={id}
                label={name}
                under={other}
                on={meal?.extraIds.includes(id) ?? false}
                role="checkbox"
                onPress={() => toggleExtra(id)}
              />
            ))}
          </Wrap>
        </Section>
      )}

      {meal && notes && !past && table.eaters.length > 1 && (
        <AtTheTable
          table={table}
          meal={meal}
          names={names}
          mealType={mealType}
          notes={notes}
          // On rice, these make a meal of it without the curry.
          offers={
            meal.dishIds.includes('rice')
              ? baseExtras.filter(
                  (e) => BESIDE_RICE.includes(e.id) && !meal.extraIds.includes(e.id),
                )
              : []
          }
          onOffer={toggleExtra}
        />
      )}

      <Section
        label={past ? 'What did you have?' : 'Swap for'}
        action={
          <Button
            label="Pick more"
            accessibilityLabel={`Pick more ${mealLabels[mealType].toLowerCase()} dishes`}
            size="small"
            onPress={() => router.push({ pathname: '/deck/[meal]', params: { meal: mealType } })}
          />
        }
      >
        <SwapRow
          label={past ? 'What did you have?' : 'Swap for'}
          choices={choices}
          chosen={key}
          onChoose={(choice) => setMeal(mealFromCard(choice))}
        />
      </Section>

      {tiffins.length > 0 && (
        <Section label="Or a tiffin">
          <SwapRow
            label="Or a tiffin"
            choices={tiffins}
            chosen={key}
            onChoose={(choice) => setMeal(mealFromCard(choice))}
          />
        </Section>
      )}

      {repeats && !past && (
        <Section label="Change it for">
          <Choices
            label="Change it for"
            options={[
              {
                value: 'week',
                label: week === mondayOf(today) ? 'Just this week' : 'Just next week',
              },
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

type SwapProps = {
  label: string;
  choices: readonly PlanCard[];
  chosen: string | null;
  onChoose: (card: PlanCard) => void;
};

function SwapRow({ label, choices, chosen, onChoose }: SwapProps) {
  const { width } = useWindowDimensions();
  // Three fit side by side. With more, the next one peeks in to show there are others.
  const choiceWidth = (width - 32 - 16) / 3 - (choices.length > 3 ? 12 : 0);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      className="-mx-4"
      contentContainerClassName="gap-2 px-4"
    >
      {choices.map((choice) => {
        const on = keyOf(choice) === chosen;
        return (
          <Pressable
            key={keyOf(choice)}
            accessibilityRole="radio"
            accessibilityLabel={[choice.name, choice.other, notForText(choice)]
              .filter(Boolean)
              .join(', ')}
            accessibilityState={{ checked: on }}
            onPress={() => !on && onChoose(choice)}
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
            {choice.other !== '' && (
              <Text className="-mt-1.5 text-center text-fine text-foreground">{choice.other}</Text>
            )}
            {notForText(choice) && (
              <Text className="text-center text-fine text-muted">{notForText(choice)}</Text>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
