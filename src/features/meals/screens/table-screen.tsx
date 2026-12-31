import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Face } from '@/features/household/components/face';
import { getFamily, type Person } from '@/features/family/people';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { getDiet } from '@/shared/profile/diet';
import { Button } from '@/shared/ui/button';
import { Choices } from '@/shared/ui/form';
import { Icon } from '@/shared/ui/icon';
import { goBack } from '@/shared/ui/screen-header';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { GroupTitle, Lines, LinkRow, Tile } from '@/shared/ui/tile';
import { Windows } from '@/shared/ui/windows';

import { EaterFace } from '../components/eater-face';
import { mealLabels, mealsWord } from '../labels';
import { PICKS_FOR_A_WEEK } from '../preferences';
import {
  agreedOn,
  getEater,
  getTable,
  getTurn,
  goalFor,
  joinNames,
  setHome,
  TABLE_MEALS,
  type Eater,
  type TableMeal,
  type Turn,
} from '../table';

const editPerson = (p: Person) =>
  router.push({ pathname: '/edit-person', params: { id: String(p.id) } });

/** Who eats at home, and how far each of them is with the dishes. */
export function TableScreen() {
  const db = useDb();
  const [meal, setMeal] = useState<TableMeal>('lunch');
  const [showAll, setShowAll] = useState(false);
  const { table, turns, away, elsewhere, hasFamily } = useQuery((d) => {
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
    };
  });
  const { eaters } = table;
  const alone = eaters.length < 2;
  const word = mealsWord[meal];
  const agreed = agreedOn(table.cards[meal]).length;
  const waiting = eaters.filter((e, i) => e.id !== null && turns[meal][i].left.length > 0);
  const likes = turns[meal][0].likes;
  const goal = goalFor(eaters.length, meal);

  return (
    <TaskScreen
      room="meals"
      title="Who eats at home"
      footer={!alone && <Button label="Done" main onPress={goBack} />}
    >
      {alone && away.length === 0 ? (
        <View className="gap-2 pb-2">
          <Text className="font-display text-name text-foreground">Just you, so far</Text>
          <Text className="text-body text-muted">
            Add whoever lives with you. Each of them says what they eat, and the week is planned
            from what everyone likes.
          </Text>
        </View>
      ) : (
        <>
          <Choices
            label="Meal"
            options={TABLE_MEALS.map((m) => ({ value: m, label: mealLabels[m] }))}
            value={meal}
            onChange={setMeal}
            wide
          />
          <Tile className="gap-2.5 p-4">
            <Windows count={PICKS_FOR_A_WEEK} lit={agreed} width={26} height={34} gap={6} />
            <Text className="font-display text-heading text-foreground">
              {agreed} {agreed === 1 ? word.one : word.many} everyone likes
            </Text>
            <Text className="text-body text-muted">
              {waiting.length > 0
                ? `So far. ${joinNames(waiting.map((e) => e.name))} ${waiting.length === 1 ? 'has' : 'have'} more to see.`
                : agreed >= PICKS_FOR_A_WEEK
                  ? 'Enough for a different one each day.'
                  : 'The rest of the week uses ones that most of you like.'}
            </Text>
          </Tile>
          <GroupTitle label="At home" />
          {eaters.map((eater, i) => (
            <EaterRow
              key={eater.id ?? 0}
              eater={eater}
              turn={turns[meal][i]}
              meal={meal}
              goal={goal}
            />
          ))}
          {likes < goal && (
            <Text className="px-1 text-sub text-muted">
              There are {eaters.length} of you, so about {goal} of your own likes give everyone
              enough to agree on.
            </Text>
          )}
          {away.length > 0 && <GroupTitle label="Not eating at home just now" />}
          {away.map((p) => (
            <FamilyTile
              key={p.id}
              person={p}
              action="Home now"
              onPress={() => setHome(db, p.id, true)}
            />
          ))}
        </>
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
    </TaskScreen>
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
        hidden > 0 ? `Not asked about ${hidden} ${eater.name} can’t have` : null,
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
