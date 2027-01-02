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
import { DishSearch } from '../components/dish-search';
import { KeepInMind } from '../components/keep-in-mind';
import { OffPlate } from '../components/off-plate';
import { BASES, CHAARU, isBase, MAX_DISHES, OFFS, type Off } from '../constants';
import { describeOff, mealLabels, offLabels } from '../labels';
import { nextOpen } from '../plan/counts';
import { describeMeal, getNames } from '../plan/describe';
import {
  basesOf,
  dishesOf,
  lunchFor,
  mealFromCard,
  mealKey,
  mealOfDishes,
  toggleBase,
  type Cooked,
  type Meal,
  type PlanCard,
} from '../plan/fill';
import { formatAgo, getLastHad } from '../plan/past';
import { getWeek, isRepeating, saveChoice, type Scope } from '../plan/plans';
import { getBaseExtras, getMealCards, type CardOption } from '../queries';
import { choicesAt, getNotes, getTable, joinNames } from '../table';
import { getTiffins } from '../tiffin';

type Props = {
  week: string;
  weekday: number;
  slotId: string;
  /** Carried over from the meal before, when going through the week. */
  startScope?: Scope;
};

const keyOf = (c: Cooked) => `${c.kind}:${c.id}`;
const BESIDE_RICE: readonly string[] = [CHAARU, 'avakaya'];
const notForText = ({ against = [] }: PlanCard) =>
  against.length > 0 ? `Not for ${joinNames(against).replace(/^You\b/, 'you')}` : null;

export function EditMealScreen({ week, weekday, slotId, startScope = 'week' }: Props) {
  const db = useDb();
  const today = useToday();
  const { place, places, lunch, lastHad, table, all, names, baseExtras, bases, repeats } = useQuery((d) => {
    const diet = getDiet(d);
    const atHome = getTable(d, diet);
    const { fits } = atHome;
    const { places } = getWeek(d, week, diet, atHome);
    const found = places.find((p) => p.weekday === weekday && p.slotId === slotId);
    const again = found && !atHome.allTiffin ? lunchFor(places, found) : undefined;
    return {
      place: found,
      places,
      lunch: again?.meal ?? null,
      lastHad: getLastHad(d, today),
      table: atHome,
      all: found
        ? fits.cards([
            ...getMealCards(d, found.mealType),
            ...(found.mealType === 'dinner' ? getTiffins(d) : []),
            // Curd rice, say, is only a lunch, but can be had again.
            ...(found.mealType === 'dinner' ? getMealCards(d, 'lunch') : []),
          ])
        : [],
      names: getNames(d),
      baseExtras: getBaseExtras(d).filter((e) => fits.allows('pairing', e.id)),
      bases: BASES.filter((id) => fits.allows('dish', id)),
      repeats: isRepeating(d, week),
    };
  });
  const [meal, setMeal] = useState<Meal | null>(place?.meal ?? null);
  const [off, setOff] = useState<Off | null>(place?.off ?? null);
  const [same, setSame] = useState(place?.sameAsLunch ?? false);
  const [adding, setAdding] = useState(false);
  const [scope, setScope] = useState<Scope>(startScope);
  /** Found with the search, so they stay in the row once chosen. */
  const [searched, setSearched] = useState<PlanCard[]>([]);
  if (!place) return <Redirect href="/meals" />;

  const { mealType, slot } = place;
  // Already eaten, so this only puts down what it was.
  const past = addDays(week, weekday) < today;
  const picks = choicesAt(table)[mealType];
  const slotName = slot.name.toLowerCase();
  const day = WEEKDAYS[weekday];
  const key = meal && mealKey(meal);

  // What is planned now comes first, even if it is no longer a pick.
  const planned = place.meal && mealKey(place.meal);
  const now = picks.find((c) => keyOf(c) === planned) ?? all.find((c) => keyOf(c) === planned);
  const offered: PlanCard[] = now ? [now, ...picks.filter((p) => keyOf(p) !== planned)] : picks;
  const choices: PlanCard[] = [
    ...searched.filter((s) => !offered.some((c) => keyOf(c) === keyOf(s))),
    ...offered,
  ];

  const tiffins =
    mealType === 'dinner' && !table.allTiffin
      ? table.tiffins.filter((c) => keyOf(c) !== planned)
      : [];

  const cooked = meal ? dishesOf(meal) : [];
  const savedKeys = new Set(place.meal ? dishesOf(place.meal).slice(1).map(keyOf) : []);
  const several = cooked.length > 1;
  const added = new Set(cooked.slice(1).map(keyOf));
  const onBases = meal ? basesOf(meal) : [];
  const hasCurry = cooked.some((d) => d.kind === 'curry');
  /** What can go beside these, each once, and not what is cooked as a dish already. */
  const sidesFor = (dishes: readonly Cooked[], on: readonly string[]): CardOption[] => {
    const offered = [
      ...dishes.flatMap((d) =>
        d.kind === 'dish' ? (all.find((c) => keyOf(c) === keyOf(d))?.options ?? []) : [],
      ),
      ...(dishes.some((d) => d.kind === 'curry')
        ? baseExtras.filter((e) => e.baseIds.some((id) => on.includes(id)))
        : []),
    ];
    return [...new Map(offered.map((o) => [o.id, o])).values()].filter(
      (o) => !dishes.some((d) => d.id === o.id),
    );
  };
  const extras = sidesFor(cooked, onBases);
  /** Keeps the sides that still go with something. */
  const serve = (dishes: readonly Cooked[], on: readonly string[], sides: readonly string[]) => {
    const fitting = new Set(sidesFor(dishes, on).map((o) => o.id));
    setSame(false);
    setOff(null);
    setMeal(mealOfDishes(dishes, on, sides.filter((id) => fitting.has(id))));
  };
  // Anything that could be cooked as well, with what was saved first. Tapping moves nothing.
  const others = [
    ...new Map(
      [
        ...all.filter((c) => savedKeys.has(keyOf(c))),
        ...choices,
        ...(mealType === 'dinner' ? table.tiffins : []),
        ...all.filter((c) => added.has(keyOf(c))),
      ].map((c) => [keyOf(c), c] as const),
    ).values(),
  ].filter((c) => keyOf(c) !== key && !isBase(c.id));
  const instead = off && describeOff(off, past);
  const text = meal && describeMeal(meal, names);
  // Swaps the first dish and leaves what was added.
  const firstName = (now && key === planned ? now : all.find((c) => keyOf(c) === key))?.name ?? 'it';
  /** Everything that could be this meal. A dish everyone said never to would only vanish. */
  const findable = [
    ...new Map(
      [...all, ...table.cards[mealType], ...tiffins].map((c) => [keyOf(c), c] as const),
    ).values(),
  ].filter((c) => !table.isNever(keyOf(c)) && !isBase(c.id));
  const keep = (card: PlanCard) =>
    setSearched((s) => (s.some((c) => keyOf(c) === keyOf(card)) ? s : [card, ...s]));
  const choose = (choice: PlanCard) => {
    const start = mealFromCard(choice);
    const rest = cooked.slice(1).filter((d) => keyOf(d) !== keyOf(choice));
    if (rest.length === 0) {
      setMeal(start);
      setOff(null);
      setSame(false);
      return;
    }
    const on = choice.kind === 'curry' && onBases.length === 0 ? start.dishIds : onBases;
    const sides = [...start.extraIds, ...(meal?.extraIds ?? [])];
    serve([{ kind: choice.kind, id: choice.id }, ...rest], on, sides);
  };
  const toggleDish = (choice: PlanCard) => {
    if (!meal) return;
    const on = added.has(keyOf(choice));
    const dish: Cooked = { kind: choice.kind, id: choice.id };
    serve(
      on ? cooked.filter((d) => keyOf(d) !== keyOf(choice)) : [...cooked, dish],
      onBases,
      // A dosa brings its chutney along. A curry shares what is there.
      on || choice.kind === 'curry'
        ? meal.extraIds
        : [...meal.extraIds, ...mealFromCard(choice).extraIds],
    );
  };
  const followLunch = () => {
    setMeal(lunch);
    setOff(null);
    setSame(true);
  };
  const takeOff = (next: Off | null) => {
    setMeal(null);
    setOff(next);
    setSame(false);
  };
  // Leaving it open is only a change when something was there.
  const empty = !meal && !off;
  /** Only when choosing what to cook, as it helps with nothing else. */
  const agoOf = (c: PlanCard) => {
    const had = past ? undefined : lastHad.get(keyOf(c));
    return had ? formatAgo(had, today) : null;
  };
  const wasEmpty = !place.meal && !place.off;

  const notes = meal && getNotes(table, meal, mealType);

  const toggleRice = (id: string) => {
    if (!meal) return;
    // On a dish of its own, a curry can go without rice.
    const ids = meal.mainId
      ? toggleBase(onBases, id)
      : onBases.includes(id)
        ? onBases.filter((b) => b !== id)
        : [...onBases, id].sort();
    serve(cooked, ids, meal.extraIds);
  };
  const toggleExtra = (id: string) => {
    setSame(false);
    setMeal(
      (m) =>
        m && {
          ...m,
          extraIds: m.extraIds.includes(id)
            ? m.extraIds.filter((e) => e !== id)
            : [...m.extraIds, id],
        },
    );
  };
  const save = () => {
    // Left open, dinner follows lunch.
    const choice = same ? null : meal ? { meal } : off ? { off } : null;
    saveChoice(db, { week, weekday, slotId, scope }, choice);
  };
  // Going through a week by hand, one meal after another.
  const next =
    wasEmpty && !past ? nextOpen(places, place, off ? null : meal, table.allTiffin) : undefined;
  const nextName =
    next &&
    `${next.weekday === weekday ? '' : `${WEEKDAYS[next.weekday]} `}${next.slot.name.toLowerCase()}`;
  const goNext = () => {
    if (!next) return;
    if (!empty) save();
    router.replace({
      pathname: '/edit-meal',
      params: { week, day: String(next.weekday), slot: next.slotId, scope },
    });
  };

  return (
    <TaskScreen
      room="meals"
      title={`${day} ${slotName}`}
      wall={
        // With several dishes the plate needs the room, so their names go below it.
        <View
          className={`items-center px-5 pb-[18px] pt-1 ${several ? 'gap-2.5' : 'flex-row gap-4'}`}
        >
          {meal ? (
            <MealPlate meal={meal} size={several ? 150 : 116} upTo={236} />
          ) : off ? (
            <OffPlate size={116} onWall />
          ) : (
            <View className="h-[116px] w-[116px] rounded-full border-2 border-dashed border-foreground" />
          )}
          <View className={several ? 'items-center' : 'flex-1'}>
            <Text
              accessibilityRole="header"
              className={`font-display text-foreground ${several ? 'text-center text-heading' : 'text-name'}`}
            >
              {text?.title ?? instead?.title ?? 'Nothing planned'}
            </Text>
            {text?.other ? (
              <Text
                className={`font-semibold text-foreground ${several ? 'text-center text-body' : 'text-title'}`}
              >
                {text.other}
              </Text>
            ) : null}
            <Text className={`text-body text-foreground ${several ? 'text-center' : ''}`}>
              {text?.detail ??
                (instead
                  ? instead.detail
                  : past
                    ? 'What did you have?'
                    : choices.length > 0
                      ? 'Choose from your picks'
                      : 'Search for a dish, or say below')}
            </Text>
          </View>
        </View>
      }
      footer={
        <>
          {next && (
            <Button
              label={empty ? `Skip to ${nextName}` : `Save, then ${nextName}`}
              main={!empty}
              onPress={goNext}
            />
          )}
          {!(next && empty) && (
            <Button
              label={`Save ${slotName}`}
              main={!next}
              disabled={empty && wasEmpty}
              onPress={() => {
                save();
                goBack();
              }}
            />
          )}
        </>
      }
    >
      {!past && !off && <KeepInMind table={table} />}
      {lunch && (
        <Section
          label="Lunch again?"
          hint={same ? 'It changes when lunch does.' : 'Or choose something else below.'}
        >
          <Wrap>
            <Chip label="Same as lunch" on={same} role="radio" onPress={followLunch} />
          </Wrap>
        </Section>
      )}
      {hasCurry && (
        <Section label="Have it with">
          <Wrap>
            {bases.map((id) => (
              <Chip
                key={id}
                label={names.dishes.get(id)?.name ?? id}
                under={names.dishes.get(id)?.other}
                on={onBases.includes(id)}
                role="checkbox"
                onPress={() => toggleRice(id)}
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

      {meal && (
        <Section
          label={past ? 'Had another dish too?' : 'Another dish too?'}
          hint={
            cooked.length >= MAX_DISHES
              ? `That’s ${MAX_DISHES} dishes, which is as many as fit.`
              : added.size > 0
                ? 'Tap one again to take it off.'
                : undefined
          }
          action={
            !adding && added.size === 0 ? (
              <Button
                label="Add a dish"
                size="small"
                onPress={() => setAdding(true)}
              />
            ) : undefined
          }
        >
          {(adding || added.size > 0) && (
            <DishRow agoOf={agoOf}
              label="Another dish too?"
              choices={others}
              chosen={added}
              many
              full={cooked.length >= MAX_DISHES}
              onChoose={toggleDish}
            />
          )}
          {(adding || added.size > 0) && cooked.length < MAX_DISHES && (
            <DishSearch
              label="Search for another dish"
              verb="Add"
              cards={findable.filter((c) => !cooked.some((d) => keyOf(d) === keyOf(c)))}
              onChoose={(card) => {
                keep(card);
                toggleDish(card);
              }}
            />
          )}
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
            onBases.includes('rice')
              ? baseExtras.filter(
                  (e) => BESIDE_RICE.includes(e.id) && !meal.extraIds.includes(e.id),
                )
              : []
          }
          onOffer={toggleExtra}
        />
      )}

      <Section
        label={
          past
            ? 'What did you have?'
            : !meal
              ? 'Choose a dish'
              : several
                ? `Swap ${firstName} for`
                : 'Swap for'
        }
        hint={
          choices.length > 0
            ? undefined
            : `No ${mealLabels[mealType].toLowerCase()} dishes picked yet.`
        }
        action={
          <Button
            label={choices.length > 0 ? 'Pick more' : 'Pick dishes'}
            accessibilityLabel={`${choices.length > 0 ? 'Pick more' : 'Pick'} ${mealLabels[mealType].toLowerCase()} dishes`}
            size="small"
            onPress={() => router.push({ pathname: '/deck/[meal]', params: { meal: mealType } })}
          />
        }
      >
        {choices.length > 0 && (
          <DishRow agoOf={agoOf}
            label={past ? 'What did you have?' : 'Swap for'}
            choices={choices}
            chosen={new Set(key ? [key] : [])}
            onChoose={choose}
          />
        )}
        <DishSearch
          label={`Search all ${mealLabels[mealType].toLowerCase()} dishes`}
          verb="Choose"
          cards={findable}
          onChoose={(card) => {
            keep(card);
            choose(card);
          }}
        />
      </Section>

      {tiffins.length > 0 && (
        <Section label="Or a tiffin">
          <DishRow agoOf={agoOf} label="Or a tiffin" choices={tiffins} chosen={new Set(key ? [key] : [])} onChoose={choose} />
        </Section>
      )}

      <Section
        label={past ? 'Or' : 'Or no dish'}
        hint={
          past
            ? undefined
            : off
              ? 'It stays that way when you fill the week.'
              : empty
                ? 'It stays open, and can be filled for you.'
                : undefined
        }
      >
        <View accessibilityRole="radiogroup">
          <Wrap>
            <Chip
              label={describeOff('off', past).title}
              on={off !== null}
              role="radio"
              onPress={() => takeOff(off ?? 'off')}
            />
            {!past && !lunch && (
              <Chip label="Decide later" on={empty} role="radio" onPress={() => takeOff(null)} />
            )}
          </Wrap>
        </View>
      </Section>
      {off && (
        <Section
          label={past ? 'What did you do instead?' : 'What instead?'}
          hint="Only if you want to say."
        >
          <Wrap>
            {OFFS.map(
              (why) =>
                why !== 'off' && (
                  <Chip
                    key={why}
                    label={offLabels[why]}
                    on={off === why}
                    role="checkbox"
                    onPress={() => setOff(off === why ? 'off' : why)}
                  />
                ),
            )}
          </Wrap>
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

type RowProps = {
  label: string;
  choices: readonly PlanCard[];
  chosen: ReadonlySet<string>;
  /** Each one goes on or off by itself. */
  many?: boolean;
  /** No more can be added. */
  full?: boolean;
  /** "5 days ago", if it was had lately. */
  agoOf: (card: PlanCard) => string | null;
  onChoose: (card: PlanCard) => void;
};

function DishRow({ label, choices, chosen, many, full, agoOf, onChoose }: RowProps) {
  const { width } = useWindowDimensions();
  // Three fit side by side. With more, the next one peeks in to show there are others.
  const choiceWidth = (width - 32 - 16) / 3 - (choices.length > 3 ? 12 : 0);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole={many ? undefined : 'radiogroup'}
      accessibilityLabel={label}
      className="-mx-4"
      contentContainerClassName="gap-2 px-4"
    >
      {choices.map((choice) => {
        const on = chosen.has(keyOf(choice));
        const disabled = Boolean(full) && !on;
        const ago = agoOf(choice);
        return (
          <Pressable
            key={keyOf(choice)}
            accessibilityRole={many ? 'checkbox' : 'radio'}
            disabled={disabled}
            accessibilityLabel={[
              choice.name,
              choice.other,
              ago && `last had ${ago.toLowerCase()}`,
              notForText(choice),
            ]
              .filter(Boolean)
              .join(', ')}
            accessibilityState={{ checked: on, disabled }}
            onPress={() => (many || !on) && onChoose(choice)}
            style={{
              width: choiceWidth,
              opacity: disabled ? 0.45 : 1,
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
            {ago && (
              <Text className="text-center text-fine text-muted">Last had {ago.toLowerCase()}</Text>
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
