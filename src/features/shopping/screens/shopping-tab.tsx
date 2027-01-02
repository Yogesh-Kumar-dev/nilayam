import { router } from 'expo-router';
import { View } from 'react-native';

import { useQuery } from '@/shared/db/use-query';
import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/empty';
import { GroupTitle, Lines, LinkRow, Tile } from '@/shared/ui/tile';

import { Bag } from '../components/bag';
import { NoteCard, Pile } from '../components/paper';
import { countThings, getNotes, inBag, stillToGet, titleOf, type Note } from '../notes';

const write = () => router.push({ pathname: '/shopping-note', params: { new: '1' } });
const open = ({ id }: Note) =>
  router.push({ pathname: '/shopping-note', params: { id: String(id) } });

/** Notes written in advance, the one that is out, and bags waiting to be unpacked. */
export function ShoppingTab() {
  const notes = useQuery(getNotes);
  const of = (state: Note['state']) => notes.filter((n) => n.state === state);
  const waiting = of('waiting');
  const out = of('out')[0];
  const bags = of('bag');
  const old = of('done').length;
  return (
    <>
      {out && (
        <>
          <GroupTitle label="With you now" />
          <NoteCard
            note={out}
            line={
              stillToGet(out).length === 0
                ? 'You have everything'
                : `${stillToGet(out).length} more to get`
            }
            onPress={() => open(out)}
          />
        </>
      )}
      {bags.map((n) => (
        <Tile
          key={n.id}
          onPress={() => open(n)}
          accessibilityHint="Writes down what it cost"
          className="flex-row items-center gap-3.5 px-3.5 py-2.5"
        >
          <Bag count={inBag(n).length} width={56} />
          <Lines
            title="Unpack your bag"
            lines={[titleOf(n), `${countThings(inBag(n).length)} to write down`]}
          />
        </Tile>
      ))}
      {waiting.length > 0 && (
        <>
          <GroupTitle label={out ? 'For later' : 'Your notes'} />
          <Pile>
            {waiting.map((n) => (
              <NoteCard key={n.id} note={n} onPress={() => open(n)} />
            ))}
          </Pile>
        </>
      )}
      {waiting.length === 0 && !out && bags.length === 0 ? (
        <Empty
          title="Nothing to buy"
          text="Write a note as things run out. Take it along when you go, or order from it."
          action={{ label: 'Write a note', onPress: write }}
        />
      ) : (
        <Button label={waiting.length > 0 ? 'Another note' : 'Write a note'} main onPress={write} />
      )}
      <View className="pt-1">
        <LinkRow label="I ordered something" onPress={() => router.push('/shopping-order')} />
        {old > 0 && (
          <LinkRow
            label="Old notes"
            detail={String(old)}
            onPress={() => router.push('/old-notes')}
          />
        )}
      </View>
    </>
  );
}
