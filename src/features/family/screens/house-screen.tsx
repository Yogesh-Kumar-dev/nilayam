import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { useQuery } from '@/shared/db/use-query';
import { Button } from '@/shared/ui/button';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';

import { House, type Shown } from '../components/house';
import { callFamily, getFamilyName } from '../family-name';
import { closest } from '../house';
import { readKin } from '../kin';
import { bracketOf, describeRelation, getFamily, type Person } from '../people';

const add = () => router.push('/edit-person');
const open = (p: Person) => router.push({ pathname: '/person', params: { id: String(p.id) } });

/** A floor for each generation, and a window for each person. */
export function HouseScreen() {
  const { people, kin, you } = useQuery(getFamily);
  const name = useQuery(getFamilyName);
  const [chosen, setChosen] = useState<number | null>(null);
  if (!you) {
    return (
      <TaskScreen
        room="people"
        title={callFamily(name)}
        scroll={false}
        footer={<Button label="Add someone" main onPress={add} />}
      >
        <ScrollView contentContainerClassName="gap-3 pb-3">
          <House name={name} people={[NOBODY]} kin={ALONE} you={0} chosen={null} onChoose={add} />
          <Text className="px-6 text-center text-body text-muted">
            Start with anyone: your mother, your son, your husband. Everyone finds their own floor.
          </Text>
        </ScrollView>
      </TaskScreen>
    );
  }
  const person = people.find((p) => p.id === chosen) ?? you;
  const near = closest(kin, person.id);
  const namesOf = (word: string, ids: number[]) => {
    const names = ids.flatMap((id) => people.find((p) => p.id === id)?.name ?? []);
    return names.length > 0 ? `${word}: ${names.join(', ')}` : null;
  };
  return (
    <TaskScreen
      room="people"
      title={callFamily(name)}
      action={{ label: 'Add', onPress: add }}
      scroll={false}
      footer={
        <Tile className="flex-row items-center gap-3 px-3.5 py-2.5">
          <Lines
            title={person.family === 'you' ? person.name : `${person.name} (${bracketOf(person)})`}
            lines={[
              person.family === 'you' ? 'Your own page' : describeRelation(person),
              namesOf(near.parents.length > 1 ? 'Parents' : 'Parent', near.parents),
              namesOf(near.children.length > 1 ? 'Children' : 'Child', near.children),
            ]}
          />
          <Button
            label="Open"
            accessibilityLabel={`Open ${person.name}’s page`}
            size="small"
            main
            onPress={() => open(person)}
          />
        </Tile>
      }
    >
      <ScrollView contentContainerClassName="grow">
        <House
          name={name}
          people={people}
          kin={kin}
          you={you.id}
          chosen={person.id}
          onChoose={setChosen}
        />
      </ScrollView>
    </TaskScreen>
  );
}

const NOBODY: Shown = {
  id: 0,
  name: 'You',
  calls: '',
  relation: 'you',
  photo: null,
  passed: false,
  family: 'you',
};
const ALONE = readKin([]);
