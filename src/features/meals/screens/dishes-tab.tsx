import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { getFamily, type Person } from '@/features/family/people';
import { Face } from '@/features/household/components/face';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { getDiet } from '@/shared/profile/diet';
import { Button } from '@/shared/ui/button';
import { Choices } from '@/shared/ui/form';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';
import { GroupTitle, Lines, LinkRow, Tile } from '@/shared/ui/tile';
import { Windows } from '@/shared/ui/windows';

import { EaterFace } from '../components/eater-face';
import { Plate } from '../components/plate';
import { MEAL_TYPES, type MealType } from '../constants';
import { dietLabels, mealLabels, mealsWord } from '../labels';
import { getNevers, PICKS_FOR_A_WEEK } from '../preferences';
import {
  agreedOn,
  getEater,
  getTable,
  getTurn,
  goalFor,
  isTableMeal,
  joinNames,
  setHome,
  TABLE_MEALS,
  type Eater,
  type Table,
  type TableMeal,
  type Turn,
} from '../table';

const covers: Record<MealType, { dishIds: string[]; pairingIds: string[] }> = {
  breakfast: { dishIds: ['masala-dosa'], pairingIds: ['sambar', 'coconut-chutney'] },
  lunch: { dishIds: ['rice', 'roti'], pairingIds: ['dal-tadka'] },
  snack: { dishIds: ['samosa'], pairingIds: ['mint-chutney'] },
  dinner: { dishIds: ['roti'], pairingIds: ['palak-paneer'] },
};

const editPerson = (p: Person) =>
  router.push({ pathname: '/edit-person', params: { id: String(p.id) } });

/**
 * Who likes what. On your own it is your meals. Once others eat here it is everyone, one
 * meal at a time with you first, so nobody is listed twice.
 */
export function DishesTab() {
  const db = useDb();
  const [meal, setMeal] = useState<MealType>('lunch');
  const [showAll, setShowAll] = useState(false);
  const { table, turns, away, elsewhere, hasFamily, neverCount, diet } = useQuery((d) => {
    const found = getTable(d, getDiet(d));
    const family = getFamily(d).people.filter((p) => p.family !== 'you' && !p.passed);
    const notHere = family.filter((p) => !found.eaters.some((e) => e.id === p.id));
    const isAway = (p: Person) => {
      const eater = getEater(d, p.id);
      return Boolean(eater?.atHome && eater.away);
    };
    return {
      table: found,
      turns: Object.fromEntries(
        TABLE_MEALS.map((m) => [m, found.eaters.map((e) => getTurn(d, found, e, m))]),
      ) as Record<TableMeal, Turn[]>,
      away: notHere.filter(isAway),
      elsewhere: notHere.filter((p) => !isAway(p)),
      hasFamily: family.length > 0,
      neverCount: getNevers(d).length,
      diet: getDiet(d),
    };
  });
  const people = table.eaters.length;
  const alone = people < 2;
  // Dinner is the same as lunch, so it needs no picks of its own.
  const lunchAgain = !table.allTiffin && table.cards.lunch.length > 0;
  const yours = (m: MealType) => (
    <MealTile
      key={m}
      meal={m}
      count={table.picks[m].length}
      goal={goalFor(people, m)}
      optional={m === 'dinner' && lunchAgain}
    />
  );

  return (
    <>
      {alone ? (
        MEAL_TYPES.map(yours)
      ) : (
        <>
          <Choices
            label="Meal"
            options={MEAL_TYPES.map((m) => ({ value: m, label: mealLabels[m] }))}
            value={meal}
            onChange={setMeal}
            wide
            compact
          />
          {isTableMeal(meal) ? (
            <>
              {meal === 'dinner' && lunchAgain && (
                <Text className="px-1 text-body text-muted">
                  Dinner is the same as lunch. These are for the days you want something else.
                </Text>
              )}
              <Everyone table={table} turns={turns[meal]} meal={meal} />
            </>
          ) : (
            <>
              {yours(meal)}
              <Text className="px-1 text-sub text-muted">
                Snacks are yours to choose. The others aren’t asked about them.
              </Text>
            </>
          )}
        </>
      )}
      <LinkRow
        label="Dishes you swiped away"
        detail={String(neverCount)}
        onPress={() => router.push('/never')}
      />
      <LinkRow label="All dishes, and what the cook makes" onPress={() => router.push('/dishes')} />
      <LinkRow
        label="Diet and dish names"
        detail={dietLabels[diet]}
        onPress={() => router.push('/meal-choices')}
      />

      {away.length > 0 && <GroupTitle label="Not at home just now" />}
      {away.map((p) => (
        <FamilyTile
          key={p.id}
          person={p}
          action="Home now"
          onPress={() => setHome(db, p.id, true)}
        />
      ))}
      {alone && (
        <View className="px-1 pt-2">
          <Text className="font-semibold text-title text-foreground">Who else eats at home?</Text>
          <Text className="text-sub text-muted">
            They can say what they like too, and the week suits all of you.
          </Text>
        </View>
      )}
      {(alone || showAll) &&
        elsewhere.map((p) => <FamilyTile key={p.id} person={p} action="Lives here" />)}
      {!alone && !showAll && elsewhere.length > 0 && (
        <LinkRow
          label="Living elsewhere"
          detail={`${elsewhere.length} in the family`}
          onPress={() => setShowAll(true)}
        />
      )}
      <LinkRow
        label={hasFamily ? 'Add someone new' : 'Add someone to the family'}
        onPress={() => router.push('/edit-person')}
      />
    </>
  );
}

type EveryoneProps = { table: Table; turns: Turn[]; meal: TableMeal };

/** One meal: what everyone likes, then each person. */
function Everyone({ table, turns, meal }: EveryoneProps) {
  const { eaters } = table;
  const word = mealsWord[meal];
  const agreed = agreedOn(table.cards[meal]).length;
  const waiting = eaters.filter((e, i) => e.id !== null && turns[i].left.length > 0);
  const { likes } = turns[0];
  const goal = goalFor(eaters.length, meal);
  return (
    <>
      <Tile
        className="gap-2 p-4"
        accessibilityLabel={`${agreed} ${agreed === 1 ? word.one : word.many} everyone likes`}
        accessibilityHint="Shows them all"
        onPress={() => router.push({ pathname: '/liked/[meal]', params: { meal } })}
      >
        <Windows count={PICKS_FOR_A_WEEK} lit={agreed} width={22} height={29} gap={5} />
        <View className="flex-row items-center gap-2">
          <Text className="flex-1 font-display text-heading text-foreground">
            {agreed} {agreed === 1 ? word.one : word.many} everyone likes
          </Text>
          <Icon name="forward" size={20} />
        </View>
        <Text className="text-body text-muted">
          {waiting.length > 0
            ? `So far. ${joinNames(waiting.map((e) => e.name))} ${waiting.length === 1 ? 'has' : 'have'} more to see.`
            : agreed >= PICKS_FOR_A_WEEK
              ? 'Enough for a different one each day.'
              : 'The rest of the week uses ones that most of you like.'}
        </Text>
      </Tile>
      {eaters.map((eater, i) => (
        <EaterRow key={eater.id ?? 0} eater={eater} turn={turns[i]} meal={meal} goal={goal} />
      ))}
      {likes < goal && (
        <Text className="px-1 text-sub text-muted">
          There are {eaters.length} of you, so about {goal} of your own likes give everyone enough
          to agree on.
        </Text>
      )}
      {likes > 0 && (
        <LinkRow
          label={`Your ${mealLabels[meal].toLowerCase()} picks`}
          detail={String(likes)}
          onPress={() => router.push({ pathname: '/picks/[meal]', params: { meal } })}
        />
      )}
    </>
  );
}

type RowProps = { eater: Eater; turn: Turn; meal: TableMeal; goal: number };

function EaterRow({ eater, turn, meal, goal }: RowProps) {
  const you = eater.id === null;
  const { all, left, likes, hidden } = turn;
  const started = left.length < all.length;
  const done = you ? likes >= goal : left.length === 0;
  const lines = you
    ? [
        `You like ${likes} of ${all.length}`,
        meal === 'dinner' && eater.tiffinAtNight ? 'You have tiffin at night' : null,
      ]
    : [
        !started
          ? `${all.length} to see`
          : left.length > 0
            ? `Likes ${likes}, ${left.length} left to see`
            : `Likes ${likes} of ${all.length}`,
        meal === 'dinner' && eater.tiffinAtNight ? 'Has tiffin at night' : null,
        hidden > 0 ? `Not asked about ${hidden} outside what ${eater.name} eats` : null,
      ];
  const open = () =>
    you
      ? router.push({ pathname: '/deck/[meal]', params: { meal } })
      : router.push({ pathname: '/turn/[meal]', params: { meal, person: String(eater.id) } });

  return (
    <Tile className="flex-row items-center gap-3 py-2.5 pl-2.5 pr-3.5">
      <EaterFace eater={eater} />
      <Lines title={eater.name} lines={lines} />
      {done && <Icon name="check" size={20} />}
      <Button
        label={
          done
            ? you
              ? 'Add more'
              : 'See again'
            : started && !(you && likes === 0)
              ? 'Continue'
              : 'Start'
        }
        accessibilityLabel={`${eater.name}, ${mealLabels[meal].toLowerCase()} dishes`}
        size="small"
        main={!done}
        onPress={open}
      />
    </Tile>
  );
}

type FamilyProps = { person: Person; action: string; onPress?: () => void };

function FamilyTile({ person, action, onPress }: FamilyProps) {
  return (
    <Tile className="flex-row items-center gap-3 py-2.5 pl-2.5 pr-3.5">
      <Face contact={person} />
      <Lines title={person.name} lines={[person.relation]} />
      <Button
        label={action}
        accessibilityLabel={`${person.name}, ${action.toLowerCase()}`}
        size="small"
        onPress={onPress ?? (() => editPerson(person))}
      />
    </Tile>
  );
}

type TileProps = { meal: MealType; count: number; goal: number; optional: boolean };

function MealTile({ meal, count, goal, optional }: TileProps) {
  const { dishIds, pairingIds } = covers[meal];
  const name = mealLabels[meal].toLowerCase();
  const enough = count >= goal;
  return (
    <Tile>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${mealLabels[meal]}, ${count} picked. See your picks`}
        disabled={count === 0}
        onPress={() => router.push({ pathname: '/picks/[meal]', params: { meal } })}
        className="flex-1 flex-row items-center gap-3 active:opacity-60"
      >
        <Plate dishIds={dishIds} pairingIds={pairingIds} size={60} />
        <View className="flex-1 gap-1">
          <Text className="font-semibold text-title text-foreground">{mealLabels[meal]}</Text>
          <Windows
            count={goal}
            lit={count}
            {...(goal > PICKS_FOR_A_WEEK && { width: 7, height: 13, gap: 2 })}
          />
          <Text className="text-sub text-muted">
            {optional && !enough
              ? `Same as lunch. ${count > 0 ? `${count} picked` : 'Pick some'} for a change`
              : !enough
              ? `${count} of ${goal} picked`
              : goal > PICKS_FOR_A_WEEK
                ? `${count} picked`
                : `${count} picked, no repeats`}
          </Text>
        </View>
      </Pressable>
      <Button
        label={count === 0 ? 'Start' : enough ? 'Add more' : 'Continue'}
        accessibilityLabel={`Choose ${name} dishes`}
        size="small"
        main={count === 0 && !optional}
        onPress={() => router.push({ pathname: '/deck/[meal]', params: { meal } })}
      />
    </Tile>
  );
}
