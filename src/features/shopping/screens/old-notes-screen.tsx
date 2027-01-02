import { router } from 'expo-router';
import { View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatDayFrom } from '@/shared/lib/dates';
import { formatRupees } from '@/shared/lib/money';
import { useToday } from '@/shared/lib/use-today';
import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/empty';
import { DeleteButton } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';

import { inkOf, Line, NoteCard, Paper, Pile } from '../components/paper';
import {
  deleteNote,
  getOldNotes,
  titleOf,
  totalOf,
  writeAgain,
  type Item,
  type Note,
} from '../notes';

const open = (id: number) =>
  router.push({ pathname: '/shopping-note', params: { id: String(id) } });
const dayOf = (note: Note, today: string) =>
  note.doneOn === today ? 'Today' : note.doneOn ? formatDayFrom(note.doneOn, today) : '';

/** The same papers, crossed off, the latest first. */
export function OldNotesScreen() {
  const today = useToday();
  const notes = useQuery(getOldNotes);
  return (
    <TaskScreen room="household" title="Old notes">
      {notes.length === 0 ? (
        <Empty title="No old notes yet" text="A note comes here once its bag is unpacked." />
      ) : (
        <Pile>
          {notes.map((n) => {
            const total = totalOf(n);
            return (
              <NoteCard
                key={n.id}
                note={n}
                line={[dayOf(n, today), total > 0 && formatRupees(total)]
                  .filter(Boolean)
                  .join(', ')}
                onPress={() => open(n.id)}
              />
            );
          })}
        </Pile>
      )}
    </TaskScreen>
  );
}

/** What one thing cost, or that it shared a bill. */
function priceOf(item: Item, note: Note): string {
  if (!item.got) return 'Not bought';
  if (!item.paid) return '';
  const shared = note.items.filter((i) => i.expenseId === item.expenseId);
  if (shared.length === 1) return formatRupees(item.paid);
  return note.app ? '' : `On a bill of ${formatRupees(item.paid)}`;
}

export function OldNote({ note }: { note: Note }) {
  const db = useDb();
  const today = useToday();
  const total = totalOf(note);
  return (
    <TaskScreen
      room="household"
      title={dayOf(note, today)}
      footer={
        <Button
          label="Write this note again"
          main
          onPress={() => {
            const next = writeAgain(db, note.id);
            if (next !== undefined) {
              router.replace({ pathname: '/shopping-note', params: { id: String(next) } });
            }
          }}
        />
      }
    >
      <Paper>
        <View className="px-4 py-2.5">
          <Text className="font-display text-heading text-foreground">{titleOf(note)}</Text>
          <Text className="text-sub text-muted">
            {note.app ? `Ordered on ${note.app}` : 'Bought at the shops'}
          </Text>
        </View>
        {note.items.map((i) => (
          <Line key={i.id}>
            <Text
              className={`flex-1 py-2 pl-4 font-semibold text-title ${i.got ? 'line-through' : ''}`}
              style={{ color: inkOf(i.got) }}
            >
              {i.name}
            </Text>
            <Text className="max-w-[45%] px-4 text-right text-sub text-foreground">
              {priceOf(i, note)}
            </Text>
          </Line>
        ))}
        {total > 0 && (
          <Line>
            <Text className="flex-1 py-2 pl-4 font-display text-title text-foreground">Total</Text>
            <Text className="px-4 font-display text-title text-foreground">
              {formatRupees(total)}
            </Text>
          </Line>
        )}
        <Line>
          <View />
        </Line>
      </Paper>
      <View className="pt-2">
        <DeleteButton
          label="Delete this note"
          onDelete={() => {
            goBack();
            deleteNote(db, note.id);
          }}
        />
        {total > 0 && (
          <Text className="px-1 pt-2 text-center text-sub text-muted">
            What you paid stays in Expenses.
          </Text>
        )}
      </View>
    </TaskScreen>
  );
}
