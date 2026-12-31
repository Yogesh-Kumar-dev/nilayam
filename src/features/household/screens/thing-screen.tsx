import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useQuery } from '@/shared/db/use-query';
import { daysBetween, formatDay, formatDayFrom } from '@/shared/lib/dates';
import { formatRupees } from '@/shared/lib/money';
import { useMinute } from '@/shared/lib/use-minute';
import { useToday } from '@/shared/lib/use-today';
import { colors } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { IconButton } from '@/shared/ui/icon-button';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { GroupTitle, Lines, Row, Tile } from '@/shared/ui/tile';
import { Windows } from '@/shared/ui/windows';
import { copyText } from '@/shared/vault/device';

import { doneWord, kindLabels } from '../catalogue';
import { describeRepeat, getChores } from '../chores';
import { Picture } from '../components/picture';
import {
  describeDue,
  getDetails,
  getDues,
  getInside,
  getPast,
  getThing,
  isSoon,
  nextOf,
  whenDue,
  type Detail,
  type Due,
  type Past,
} from '../things';

const FEW = 5;

export function ThingScreen({ id }: { id?: number }) {
  const thing = useQuery((d) => (id === undefined ? undefined : getThing(d, id)));
  if (!thing) return <Redirect href="/household" />;
  return <Page id={thing.id} />;
}

function Page({ id }: { id: number }) {
  const today = useToday();
  const now = useMinute();
  const found = useQuery((d) => {
    const thing = getThing(d, id);
    return {
      thing,
      home: thing?.insideId ? getThing(d, thing.insideId)?.name : undefined,
      details: getDetails(d, id),
      dues: getDues(d, id),
      inside: getInside(d, id).map((t) => ({ ...t, next: nextOf(getDues(d, t.id), today) })),
      chores: getChores(d, now).filter((c) => c.thingId === id),
      past: getPast(d, id),
    };
  });
  const [all, setAll] = useState(false);
  const { thing, home, details, dues, inside, chores, past } = found;
  if (!thing) return null;

  const params = { thing: String(id) };
  const shown = all ? past : past.slice(0, FEW);
  return (
    <TaskScreen
      room="household"
      title={thing.kind === 'other' ? '' : kindLabels[thing.kind].one}
      action={{
        label: 'Change',
        onPress: () => router.push({ pathname: '/edit-thing', params: { id: String(id) } }),
      }}
      wall={
        <View className="flex-row items-center gap-4 px-5 pb-[18px] pt-1">
          <Picture thing={thing} width={112} />
          <View className="flex-1">
            <Text accessibilityRole="header" className="font-display text-name text-foreground">
              {thing.name}
            </Text>
            {home && <Text className="text-body text-foreground">In {home}</Text>}
          </View>
        </View>
      }
      footer={
        <Button
          label="Add something that’s due"
          main
          onPress={() => router.push({ pathname: '/due', params })}
        />
      }
    >
      {details.map((d) => (
        <DetailTile key={d.id} detail={d} />
      ))}

      {dues.length > 0 && <GroupTitle label="What’s due" />}
      {dues.map((due) => (
        <DueTile key={due.id} due={due} today={today} />
      ))}

      {inside.length > 0 && <GroupTitle label="Inside it" />}
      {inside.map((t) => (
        <Tile
          key={t.id}
          onPress={() => router.push({ pathname: '/thing', params: { id: String(t.id) } })}
          className="flex-row items-center gap-3 py-2.5 pl-2.5 pr-3.5"
        >
          <View className="h-[62px] w-[58px] items-center justify-end rounded-b-lg rounded-t-[29px] bg-background pb-1.5">
            <Picture thing={t} width={48} />
          </View>
          <Lines title={t.name} lines={[t.next && describeDue(t.next, today)]} />
        </Tile>
      ))}

      <GroupTitle label="Its chores" />
      {chores.map((c) => (
        <Row
          key={c.id}
          title={c.name}
          lines={[describeRepeat(c).replace(/^./, (l) => l.toUpperCase())]}
          side={c.state === 'finished' ? 'Finished' : c.day <= today ? 'Today' : formatDay(c.day)}
          quiet={c.state === 'finished'}
          onPress={() => router.push({ pathname: '/chore', params: { id: String(c.id) } })}
        />
      ))}
      <Button
        label="Add a chore for it"
        onPress={() => router.push({ pathname: '/chore', params })}
      />

      <GroupTitle label="History" />
      {past.length === 0 && (
        <Text className="px-1 text-sub text-muted">
          Repairs, services and what they cost will be listed here.
        </Text>
      )}
      {shown.map((p) => (
        <PastRow key={p.key} past={p} today={today} />
      ))}
      {past.length > shown.length && (
        <Button label={`Show all ${past.length}`} onPress={() => setAll(true)} />
      )}
      <Button
        label="Add to the history"
        onPress={() => router.push({ pathname: '/history', params })}
      />
    </TaskScreen>
  );
}

function DetailTile({ detail: { label, value } }: { detail: Detail }) {
  const [copied, setCopied] = useState(false);
  return (
    <Tile className="min-h-[66px] flex-row items-center gap-2 rounded-2xl py-2.5 pl-3.5 pr-2.5">
      <View className="flex-1">
        <Text className="text-meta text-muted">{label}</Text>
        <Text className="font-semibold text-title text-foreground">{value}</Text>
      </View>
      <IconButton
        icon={copied ? 'check' : 'copy'}
        label={`Copy the ${label.toLowerCase()}`}
        onPress={async () => {
          await copyText(value);
          setCopied(true);
        }}
      />
    </Tile>
  );
}

function DueTile({ due, today }: { due: Due; today: string }) {
  const word = doneWord(due.name);
  const soon = isSoon(due, today);
  const days = daysBetween(today, due.endsOn);
  const near = days < 60 ? `, ${whenDue(due, today)}` : '';
  const when = word
    ? `${formatDayFrom(due.endsOn, today)}${near}`
    : days < 0
      ? `Ended ${formatDayFrom(due.endsOn, today)}`
      : `Ends ${formatDayFrom(due.endsOn, today)}${near}`;
  return (
    <Tile>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${due.name}, ${when}`}
        accessibilityHint="Changes it"
        onPress={() =>
          router.push({
            pathname: '/due',
            params: { thing: String(due.thingId), id: String(due.id) },
          })
        }
        className="flex-1 active:opacity-60"
      >
        <Text className="font-semibold text-title text-foreground">{due.name}</Text>
        <Text className={`text-sub ${soon ? 'font-semibold text-alert' : 'text-muted'}`}>{when}</Text>
        {due.note !== '' && <Text className="text-sub text-muted">{due.note}</Text>}
      </Pressable>
      {word && (
        <Button
          label={word}
          accessibilityLabel={`${due.name}: ${word.toLowerCase()}`}
          size="small"
          main={soon}
          onPress={() =>
            router.push({
              pathname: '/history',
              params: { thing: String(due.thingId), due: String(due.id) },
            })
          }
        />
      )}
    </Tile>
  );
}

function PastRow({ past: { id, name, day, cost, note }, today }: { past: Past; today: string }) {
  const row = (
    <>
      <Windows count={1} lit={1} width={13} height={19} light={colors.lit} />
      <View className="flex-1">
        <Text className="font-semibold text-body text-foreground">{name}</Text>
        <Text className="text-sub text-muted">
          {formatDayFrom(day, today)}
          {note ? `, ${note}` : ''}
        </Text>
      </View>
      {cost !== null && (
        <Text className="font-semibold text-body text-foreground">{formatRupees(cost)}</Text>
      )}
    </>
  );
  const style = 'min-h-12 flex-row items-center gap-3 px-1';
  if (id === null) return <View className={style}>{row}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Changes it"
      onPress={() => router.push({ pathname: '/history', params: { id: String(id) } })}
      className={`${style} active:opacity-60`}
    >
      {row}
    </Pressable>
  );
}
