import { Redirect, router } from 'expo-router';

import { useQuery } from '@/shared/db/use-query';
import { formatDayFrom, formatMonth } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { Empty } from '@/shared/ui/empty';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Row } from '@/shared/ui/tile';

import { getNotes, isNow, ofKind, type Note } from '../notes';
import { getPerson } from '../people';
import { Moment } from './person-screen';

const open = (n: Note) => router.push({ pathname: '/note', params: { id: String(n.id) } });

/** Every moment, what someone used to love, or what they were given. */
export function NotesScreen({ person: id = 0, kind }: { person?: number; kind?: string }) {
  const today = useToday();
  const { person, notes } = useQuery((d) => ({ person: getPerson(d, id), notes: getNotes(d, id) }));
  if (!person) return <Redirect href="/family" />;
  const moments = kind === 'moment';
  const items = moments
    ? ofKind(notes, 'moment')
    : ofKind(notes, kind === 'gift' ? 'gift' : 'into')
        .filter((n) => !isNow(n))
        .sort((a, b) => (b.endedOn ?? '').localeCompare(a.endedOn ?? ''));
  return (
    <TaskScreen
      room={person.passed ? 'hall' : 'people'}
      title={moments ? 'Moments' : kind === 'gift' ? 'Already given' : 'Used to love'}
    >
      {items.length === 0 && (
        <Empty title="Nothing here" text="There is nothing in this list any more." />
      )}
      {items.map((n) =>
        moments ? (
          <Moment key={n.id} note={n} today={today} />
        ) : (
          <Row
            key={n.id}
            title={n.title}
            lines={[
              n.endedOn &&
                (kind === 'gift'
                  ? `Given on ${formatDayFrom(n.endedOn, today)}`
                  : `Until ${formatMonth(n.endedOn)}`),
              n.detail,
            ]}
            onPress={() => open(n)}
          />
        ),
      )}
    </TaskScreen>
  );
}
