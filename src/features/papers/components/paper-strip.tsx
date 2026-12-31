import { router } from 'expo-router';
import { Image, Pressable, View } from 'react-native';

import { Columns } from '@/features/household/components/alcove';
import { formatDay } from '@/shared/lib/dates';
import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';
import { toImage } from '@/shared/papers/types';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';
import { GroupTitle } from '@/shared/ui/tile';

import { endsSoon, type Owner, type PaperCard } from '../papers';

const ARCH = {
  borderTopLeftRadius: 60,
  borderTopRightRadius: 60,
  borderBottomLeftRadius: 12,
  borderBottomRightRadius: 12,
};

type Props = { papers: PaperCard[]; owner: Owner; today: string };

/** Papers standing in a row, with an empty place for the next one. */
export function PaperStrip({ papers, owner, today }: Props) {
  const params = {
    ...(owner.thingId !== null && { thing: String(owner.thingId) }),
    ...(owner.issueId !== null && { issue: String(owner.issueId) }),
  };
  return (
    <>
      <GroupTitle label="Papers" />
      <Columns count={3}>
        {[
          ...papers.map((paper) => <PaperTile key={paper.id} paper={paper} today={today} />),
          <Pressable
            key="add"
            accessibilityRole="button"
            accessibilityLabel="Add a paper"
            onPress={() => router.push({ pathname: '/edit-paper', params })}
            className="active:opacity-60"
          >
            <View
              className="h-[112px] items-center justify-center border-2 border-dashed border-off"
              style={ARCH}
            >
              <Icon name="plus" size={30} />
            </View>
            <Text className="px-0.5 pt-1.5 font-semibold text-body text-foreground">Add</Text>
          </Pressable>,
        ]}
      </Columns>
    </>
  );
}

function PaperTile({ paper, today }: { paper: PaperCard; today: string }) {
  const { tint } = useRoom();
  const { id, name, thumb, pages, ends } = paper;
  const soon = endsSoon(ends, today);
  const line = ends
    ? `${ends < today ? 'Ended' : 'Ends'} ${ends.slice(0, 4) === today.slice(0, 4) || soon ? formatDay(ends) : `in ${ends.slice(0, 4)}`}`
    : `${pages} ${pages === 1 ? 'page' : 'pages'}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${line}`}
      onPress={() => router.push({ pathname: '/paper', params: { id: String(id) } })}
      className="active:opacity-70"
    >
      <View
        className="h-[112px] items-center justify-end overflow-hidden pb-2.5"
        style={[ARCH, { backgroundColor: tint }]}
      >
        <Image
          source={toImage(thumb)}
          resizeMode="contain"
          style={{
            width: '70%',
            height: 84,
            backgroundColor: colors.background,
            borderRadius: 5,
          }}
        />
      </View>
      <Text className="px-0.5 pt-1.5 font-semibold text-body text-foreground">{name}</Text>
      <Text className={`px-0.5 text-meta ${soon ? 'font-semibold text-alert' : 'text-muted'}`}>
        {line}
      </Text>
    </Pressable>
  );
}
