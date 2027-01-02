import { useMemo, useState } from 'react';
import { Keyboard, View } from 'react-native';

import { useQuery } from '@/shared/db/use-query';
import { formatDayFrom } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { Chip } from '@/shared/ui/chip';
import { DayDoor } from '@/shared/ui/day-door';
import { Wrap } from '@/shared/ui/form';
import { SearchField } from '@/shared/ui/search-field';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Tile } from '@/shared/ui/tile';

import { findEntries, getEverything, getIdeas, longAgo } from '../pages';
import { openDay } from './days-screen';

/** More than this is quicker to find with another word. */
const MOST = 40;

/** When something last happened at home, and every time before that. */
export function FindScreen() {
  const today = useToday();
  const all = useQuery((d) => getEverything(d, today));
  const [query, setQuery] = useState('');
  const found = useMemo(() => findEntries(all, query), [all, query]);
  const ideas = useMemo(() => getIdeas(all), [all]);
  const asked = query.trim() !== '';
  const times = new Set(found.map((f) => f.day)).size;
  const last = found[0];
  return (
    <TaskScreen room="hall" title="When did that happen?">
      <SearchField label="Such as plumber or gas" value={query} onChange={setQuery} />
      {ideas.length > 0 && (
        <Wrap>
          {ideas.map((idea) => (
            <Chip
              key={idea}
              label={idea}
              on={idea === query}
              role="radio"
              compact
              onPress={() => {
                Keyboard.dismiss();
                setQuery(idea);
              }}
            />
          ))}
        </Wrap>
      )}
      <View accessible accessibilityLiveRegion="polite" className="px-0.5 pt-2">
        <Text className="font-display text-heading text-foreground">
          {last ? longAgo(last.day, today) : asked ? 'Nothing found' : 'What are you looking for?'}
        </Text>
        <Text className="text-body text-muted">
          {last
            ? `Last on ${formatDayFrom(last.day, today)}${times > 1 ? `. ${times} days in all` : ''}`
            : asked
              ? 'Try another word.'
              : 'It looks in what you wrote, and in what was cooked, bought and done at home.'}
        </Text>
      </View>
      {found.slice(0, MOST).map((f) => (
        <Tile
          key={f.key}
          accessibilityLabel={`${formatDayFrom(f.day, today)}, ${f.what}, ${f.line}`}
          onPress={() => openDay(f.day)}
          className="flex-row items-center gap-3 py-2 pl-2.5 pr-3.5"
        >
          <DayDoor day={f.day} />
          <View className="flex-1">
            <Text numberOfLines={3} className="font-semibold text-body text-foreground">
              {f.what}
            </Text>
            <Text className="text-sub text-muted">
              {f.line}
              {f.day.slice(0, 4) !== today.slice(0, 4) ? `, ${f.day.slice(0, 4)}` : ''}
            </Text>
          </View>
        </Tile>
      ))}
      {found.length > MOST && (
        <Text className="px-1 text-sub text-muted">Type more to see the older ones.</Text>
      )}
    </TaskScreen>
  );
}
