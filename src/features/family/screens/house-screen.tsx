import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useQuery } from '@/shared/db/use-query';
import { toImage } from '@/shared/papers/types';
import { colors, rooms } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { Lamp } from '@/shared/ui/lamp';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';

import { callFamily, getFamilyName } from '../family-name';
import { drawHouse, HOUSE } from '../house';
import { bracketOf, describeRelation, getFamily, type Person } from '../people';

const EDGE = 16;
const WALL = '#FBF4F9';
const CREAM = '#FFF6E3';
const add = () => router.push('/edit-person');
const open = (p: Person) => router.push({ pathname: '/person', params: { id: String(p.id) } });

/** A floor for each generation, and a window for each person. */
export function HouseScreen() {
  const { width } = useWindowDimensions();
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
        <ScrollView contentContainerClassName="gap-3 pb-3 pt-3.5">
          <House name={name} people={[NOBODY]} width={width} chosen={null} onChoose={add} />
          <Text className="px-6 text-center text-body text-muted">
            Start with anyone: your mother, your son, your husband. Everyone finds their own floor.
          </Text>
        </ScrollView>
      </TaskScreen>
    );
  }
  const person = people.find((p) => p.id === chosen) ?? you;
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
            lines={[person.family === 'you' ? 'Your own page' : describeRelation(person)]}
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
      <ScrollView contentContainerClassName="pb-3 pt-3.5">
        <House
          name={name}
          people={people}
          kin={kin}
          you={you.id}
          width={width}
          chosen={person.id}
          onChoose={setChosen}
        />
      </ScrollView>
    </TaskScreen>
  );
}

type Shown = Pick<Person, 'id' | 'name' | 'calls' | 'relation' | 'photo' | 'passed' | 'family'>;
const NOBODY: Shown = {
  id: 0,
  name: 'You',
  calls: '',
  relation: 'you',
  photo: null,
  passed: false,
  family: 'you',
};

type HouseProps = {
  name: string;
  people: readonly Shown[];
  kin?: Parameters<typeof drawHouse>[0];
  you?: number;
  width: number;
  chosen: number | null;
  onChoose: (id: number) => void;
};
const ALONE: Parameters<typeof drawHouse>[0] = {
  parents: () => [],
  children: () => [],
  partners: () => [],
  siblings: () => [],
  couple: () => [],
  ancestors: () => new Map(),
  descendants: () => new Map(),
};

function House({ name, people, kin = ALONE, you = 0, width, chosen, onChoose }: HouseProps) {
  const house = drawHouse(
    kin,
    you,
    people.map((p) => p.id),
    width - EDGE * 2,
  );
  const { roof, floor, person } = HOUSE;
  const w = house.width;
  const yours = house.rooms.find((r) => r.id === you)?.x ?? w / 2;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: EDGE }}
      // A big family is wider than the phone, so begin where you are.
      contentOffset={{ x: Math.max(0, yours + EDGE - width / 2), y: 0 }}
    >
      <View style={{ width: w, height: house.height }}>
        <Svg aria-hidden width={w} height={house.height}>
          <Path
            d={`M2 ${roof}V${house.height - 2}H${w - 2}V${roof}`}
            fill={WALL}
            stroke={colors.foreground}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <Path
            d={`M2 ${roof} ${w / 2} 3 ${w - 2} ${roof}Z`}
            fill={rooms.people.shades[0]}
            stroke={colors.foreground}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <Path
            d={house.floors
              .slice(1)
              .map((_, i) => `M2 ${roof + (i + 1) * floor}H${w - 2}`)
              .join('')}
            stroke={colors.foreground}
            strokeWidth={3}
          />
          <Path d={house.lines.join('')} fill="none" stroke={colors.foreground} strokeWidth={2.5} />
        </Svg>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={name ? `Family name, ${name}` : 'Give the family a name'}
          onPress={() => router.push('/family-name')}
          hitSlop={10}
          className="absolute items-center self-center active:opacity-70"
          // Low in the roof, where it is widest.
          style={{ top: roof - 34, maxWidth: w * 0.5 }}
        >
          <View className="rounded-md border-2 border-foreground bg-background px-2.5">
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1}
              className={`text-foreground ${name ? 'font-display text-title' : 'font-medium text-meta'}`}
            >
              {name || 'Add a family name'}
            </Text>
          </View>
        </Pressable>
        {house.rooms.map(({ id, x, y }) => {
          const p = people.find((q) => q.id === id);
          return p ? (
            <Window
              key={id}
              person={p}
              on={id === chosen}
              onPress={() => onChoose(id)}
              style={{ left: x - person / 2, top: y, width: person }}
            />
          ) : null;
        })}
      </View>
    </ScrollView>
  );
}

type WindowProps = {
  person: Shown;
  on: boolean;
  onPress: () => void;
  style: { left: number; top: number; width: number };
};

function Window({ person, on, onPress, style }: WindowProps) {
  const { name, photo, passed } = person;
  const bracket = person.calls || person.relation;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${bracket}`}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      className="absolute items-center gap-0.5 active:opacity-70"
      style={style}
    >
      <View
        className="items-center justify-center overflow-hidden border-foreground"
        style={{
          ...HOUSE.window,
          borderWidth: on ? 4 : 3,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          borderBottomLeftRadius: 6,
          borderBottomRightRadius: 6,
          backgroundColor: on ? colors.lit : passed ? CREAM : colors.background,
        }}
      >
        {photo ? (
          <Image
            source={toImage(photo)}
            resizeMode="cover"
            style={{ width: '100%', height: '100%' }}
          />
        ) : passed ? (
          <Lamp on size={32} />
        ) : (
          <Text
            maxFontSizeMultiplier={1}
            className="font-display text-[23px] leading-7 text-foreground"
          >
            {[...name][0]?.toUpperCase()}
          </Text>
        )}
      </View>
      <View aria-hidden className="items-center rounded px-0.5" style={{ backgroundColor: WALL }}>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.1}
          className="font-semibold text-fine leading-4 text-foreground"
        >
          {name}
        </Text>
        {bracket.toLowerCase() !== name.toLowerCase() && (
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.1}
            className="text-[12px] leading-4 text-foreground"
          >
            ({bracket})
          </Text>
        )}
      </View>
    </Pressable>
  );
}
