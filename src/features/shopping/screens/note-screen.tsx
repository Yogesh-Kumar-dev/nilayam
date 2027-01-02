import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { send } from '@/shared/lib/open';
import { feelDone, feelTap } from '@/shared/lib/touch';
import { useAwake } from '@/shared/lib/use-awake';
import { useToday } from '@/shared/lib/use-today';
import { colors, rooms } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { DeleteButton } from '@/shared/ui/form';
import { Icon } from '@/shared/ui/icon';
import { goBack } from '@/shared/ui/screen-header';
import { Sheet } from '@/shared/ui/sheet';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';

import { Bag } from '../components/bag';
import { inkOf, Line, Paper } from '../components/paper';
import { WriteLine } from '../components/write-line';
import {
  comeHome,
  countThings,
  crossOff,
  deleteNote,
  describeNote,
  dropItem,
  getActive,
  getForgotten,
  getNote,
  getNotes,
  goOut,
  inBag,
  nameNote,
  stillToGet,
  titleOf,
  writeItem,
  type Note,
} from '../notes';
import { OldNote } from './old-notes-screen';
import { UnpackScreen } from './unpack-screen';

/**
 * A note, as whatever it is now: being written, out at the shops, home in a bag, or old.
 * Without an id it is the one in hand, or a fresh paper.
 */
export function NoteScreen({ id, fresh }: { id?: number; fresh?: boolean }) {
  const db = useDb();
  const [own, setOwn] = useState(() => {
    if (id !== undefined || fresh) return id;
    return (getActive(db) ?? getNotes(db).findLast((n) => n.state === 'waiting'))?.id;
  });
  const note = useQuery((d) => (own === undefined ? undefined : getNote(d, own)));
  if (id !== undefined && own === id && !note) return <Leave />;
  if (note?.state === 'out') return <OutNote note={note} />;
  if (note?.state === 'bag') return <UnpackScreen note={note} />;
  if (note?.state === 'done') return <OldNote note={note} />;
  return <WriteNote note={note} id={own} onBegin={setOwn} />;
}

const Leave = () => <Redirect href={{ pathname: '/household', params: { tab: 'shopping' } }} />;

type WriteProps = { note?: Note; id?: number; onBegin: (id: number | undefined) => void };

function WriteNote({ note, id, onBegin }: WriteProps) {
  const db = useDb();
  const today = useToday();
  const [name, setName] = useState(note?.name ?? '');
  const [asking, setAsking] = useState(false);
  const active = useQuery(getActive);
  const forgotten = useQuery((d) => getForgotten(d, today));
  const items = note?.items ?? [];
  const write = (text: string, medicineId: number | null = null) =>
    onBegin(writeItem(db, id, text, medicineId));
  const share = (medicines: boolean) => {
    setAsking(false);
    if (note) void send(describeNote(note, medicines));
  };
  return (
    <TaskScreen
      room="household"
      title="Shopping note"
      action={
        items.length > 0
          ? {
              label: 'Send',
              onPress: () =>
                items.some((i) => i.medicineId !== null) ? setAsking(true) : share(true),
            }
          : undefined
      }
      footer={
        <>
          {active && (
            <Text className="text-center text-sub text-muted">
              You’re out with {active.name ? `“${active.name}”` : 'another note'} now. Finish that
              one before taking this.
            </Text>
          )}
          <View className="flex-row gap-2">
            {active ? (
              <Button
                label="Open that one"
                main
                className="flex-1"
                onPress={() =>
                  router.push({ pathname: '/shopping-note', params: { id: String(active.id) } })
                }
              />
            ) : (
              <Button
                label="I’m going out"
                main
                className="flex-1"
                disabled={items.length === 0}
                onPress={() => {
                  if (id !== undefined && goOut(db, id)) feelDone();
                }}
              />
            )}
            <Button
              label="I ordered it"
              main={!active}
              className="flex-1"
              disabled={items.length === 0}
              onPress={() =>
                router.push({ pathname: '/shopping-order', params: { id: String(id) } })
              }
            />
          </View>
        </>
      }
    >
      <Paper>
        <View className="flex-row items-center">
          <TextInput
            accessibilityLabel="Name of this note, if you want"
            value={name}
            // Kept as it is typed, because leaving the screen doesn't always end the editing.
            onChangeText={(text) => {
              setName(text);
              onBegin(nameNote(db, id, text));
            }}
            placeholder="To buy"
            placeholderTextColor={colors.foreground}
            selectionColor={colors.foreground}
            keyboardAppearance="light"
            returnKeyType="done"
            maxLength={40}
            className="min-h-12 min-w-0 flex-1 py-1.5 pl-4 font-display text-heading text-foreground outline-none"
          />
          <Text className="shrink-0 pr-4 text-meta text-muted">
            {items.length > 0 ? countThings(items.length) : ''}
          </Text>
        </View>
        {items.map((i) => (
          <Line key={i.id}>
            <Text className="flex-1 py-2 pl-4 font-semibold text-title text-foreground">
              {i.name}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Take ${i.name} off the note`}
              onPress={() => dropItem(db, i.id)}
              className="h-12 w-12 items-center justify-center active:opacity-60"
            >
              <Icon name="close" size={18} color={colors.muted} />
            </Pressable>
          </Line>
        ))}
        <WriteLine onWrite={write} autoFocus={items.length === 0} />
        <Line>
          <View />
        </Line>
      </Paper>
      {!name && (
        <Text className="px-1 text-sub text-muted">
          Tap “To buy” to give it a name, if you keep more than one.
        </Text>
      )}
      {forgotten.length > 0 && (
        <>
          <Text
            accessibilityRole="header"
            className="px-0.5 pt-1.5 font-semibold text-body text-foreground"
          >
            Did you forget these?
          </Text>
          {forgotten.map((m) => (
            <Tile
              key={m.name}
              color={m.medicineId === null ? undefined : rooms.health.tint}
              className="flex-row items-center gap-3 py-2 pl-3.5 pr-2"
            >
              <Lines title={m.name} lines={[m.why]} />
              <Button
                label="Write it"
                accessibilityLabel={`Write ${m.name} on the note`}
                size="small"
                onPress={() => write(m.name, m.medicineId)}
              />
            </Tile>
          ))}
        </>
      )}
      {note && (
        <View className="pt-2">
          <DeleteButton
            label="Throw this note away"
            onDelete={() => {
              goBack();
              deleteNote(db, note.id);
            }}
          />
        </View>
      )}
      <Sheet
        open={asking}
        onClose={() => setAsking(false)}
        title="Send the medicines too?"
        text="Whoever gets the note will see their names."
      >
        <Button label="Leave them out" main onPress={() => share(false)} />
        <Button label="Send everything" onPress={() => share(true)} />
      </Sheet>
    </TaskScreen>
  );
}

/** Large enough to read while walking, with the bag below it. */
function OutNote({ note }: { note: Note }) {
  useAwake();
  const db = useDb();
  const left = stillToGet(note).length;
  const bag = inBag(note).length;
  return (
    <TaskScreen
      room="household"
      title={titleOf(note)}
      footer={
        <Button
          label={bag > 0 ? 'I’m home, unpack the bag' : 'I’m not going now'}
          main={bag > 0}
          size="huge"
          onPress={() => {
            feelDone();
            comeHome(db, note.id);
          }}
        />
      }
    >
      <Paper>
        <Text
          accessibilityLiveRegion="polite"
          className="px-4 py-2.5 font-display text-heading text-foreground"
        >
          {left === 0 ? 'You have everything' : `${left} more to get`}
        </Text>
        {note.items.map((i) => (
          <Pressable
            key={i.id}
            accessibilityRole="checkbox"
            accessibilityLabel={i.name}
            accessibilityState={{ checked: i.got }}
            onPress={() => {
              feelTap();
              crossOff(db, i.id, !i.got);
            }}
            className="active:opacity-60"
          >
            <Line tall>
              <Text
                className={`flex-1 py-2.5 pl-4 font-semibold text-[21px] leading-[27px] ${i.got ? 'line-through' : ''}`}
                style={{ color: inkOf(i.got) }}
              >
                {i.name}
              </Text>
              <Text className="px-4 text-meta text-muted">{i.got ? 'In the bag' : ''}</Text>
            </Line>
          </Pressable>
        ))}
        <WriteLine tall onWrite={(text) => writeItem(db, note.id, text)} />
      </Paper>
      <View className="flex-row items-end justify-center gap-4 pt-3">
        <Bag count={bag} width={132} />
        <View className="w-[140px] pb-5">
          <Text className="font-semibold text-body text-foreground">In your bag</Text>
          <Text className="text-sub text-muted">Tap a thing on the note once you have it.</Text>
        </View>
      </View>
    </TaskScreen>
  );
}
