import { router } from 'expo-router';
import { Pressable, ScrollView } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Face } from '@/features/household/components/face';
import { useQuery } from '@/shared/db/use-query';
import { colors, rooms } from '@/shared/theme/colors';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';
import { GroupTitle, Lines, Tile } from '@/shared/ui/tile';

import { callFamily, getFamilyName } from '../family-name';
import { floorsOf } from '../kin';
import { getFamily } from '../people';

const openHouse = () => router.push('/family');

/** The nearest ones first, and the way into the house. */
export function FamilyRow() {
  const { people, kin, you } = useQuery(getFamily);
  const name = useQuery(getFamilyName);
  const others = people.filter((p) => p.family === 'kin' && !p.passed);
  const floors = you
    ? new Set(
        floorsOf(
          kin,
          you.id,
          people.map((p) => p.id),
        ).values(),
      ).size
    : 0;
  return (
    <>
      <GroupTitle label="Your family" />
      {others.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-3"
        >
          {others.map((p) => (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityLabel={`${p.name}, ${p.relation}`}
              onPress={() => router.push({ pathname: '/person', params: { id: String(p.id) } })}
              className="w-[66px] items-center gap-1 active:opacity-60"
            >
              <Face contact={p} size={60} />
              <Text
                numberOfLines={1}
                className="text-center font-semibold text-sub text-foreground"
              >
                {p.calls || p.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
      <Tile onPress={openHouse} className="flex-row items-center gap-3 px-3.5 py-2.5">
        <SmallHouse />
        <Lines
          title={callFamily(name)}
          lines={[
            people.length > 1
              ? `${people.length} people on ${floors} ${floors === 1 ? 'floor' : 'floors'}`
              : 'Add your family, and see who belongs where',
          ]}
        />
        <Icon name="forward" size={18} />
      </Tile>
    </>
  );
}

const SmallHouse = () => (
  <Svg aria-hidden width={50} height={52} viewBox="0 0 50 52">
    <Path
      d="M3 20 25 4l22 16v29H3Z"
      fill={rooms.people.accent}
      stroke={colors.foreground}
      strokeWidth={3}
      strokeLinejoin="round"
    />
    <Path d="M3 34h44" stroke={colors.foreground} strokeWidth={2.5} />
    <Path
      d="M12 31v-6a4 4 0 0 1 8 0v6ZM30 31v-6a4 4 0 0 1 8 0v6ZM12 46v-6a4 4 0 0 1 8 0v6ZM30 46v-6a4 4 0 0 1 8 0v6Z"
      fill={colors.lit}
      stroke={colors.foreground}
      strokeWidth={2}
    />
  </Svg>
);
