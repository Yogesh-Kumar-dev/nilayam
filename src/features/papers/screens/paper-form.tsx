import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, Keyboard, Pressable, ScrollView, View } from 'react-native';

import { Locked } from '@/features/digital/components/locked';
import { useVault, withoutLocking } from '@/features/digital/vault';
import { getDues, getThing } from '@/features/household/things';
import { useDb } from '@/shared/db/provider';
import { formatDayFrom } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { askToNotify } from '@/shared/notifications/device';
import { canPickPdf, pickPdf, pickPhotos, takePhoto } from '@/shared/papers/device';
import {
  MOST_PAGES,
  toImage,
  type Page,
  type Picked,
  type PickProblem,
} from '@/shared/papers/types';
import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';
import { Chip } from '@/shared/ui/chip';
import { DateSheet } from '@/shared/ui/date-sheet';
import { DeleteButton, Field, FormScreen, Section, ValueRow, Wrap } from '@/shared/ui/form';
import { Icon, type IconName } from '@/shared/ui/icon';
import { goBack } from '@/shared/ui/screen-header';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';

import { deletePaper, getPages, getPaper, isOwn, savePaper, usualNames } from '../papers';

type Props = { id?: number; thing?: number; issue?: number };

const problems: Record<PickProblem, string> = {
  camera: 'Nilayam can’t use the camera. Allow it in your phone’s settings, or pick a photo.',
  password: 'That PDF has its own password. Save a copy without one, or photograph it.',
  failed: 'That couldn’t be read. Try another file.',
};

export function PaperForm({ id, thing: thingParam, issue: issueParam }: Props) {
  const db = useDb();
  const today = useToday();
  const open = useVault((s) => s.open);
  const [saved] = useState(() => (id === undefined ? undefined : getPaper(db, id)));
  const thingId = saved ? saved.thingId : (thingParam ?? null);
  const issueId = saved ? saved.issueId : (issueParam ?? null);
  const own = isOwn({ thingId, issueId });
  const [thing] = useState(() => (thingId === null ? undefined : getThing(db, thingId)));
  const [dues] = useState(() => (thingId === null ? [] : getDues(db, thingId)));
  const [pages, setPages] = useState<Page[]>(() => (id === undefined ? [] : getPages(db, id)));
  const [name, setName] = useState(saved?.name ?? '');
  const [dueId, setDue] = useState(saved?.dueId ?? null);
  const [endsOn, setEndsOn] = useState(saved?.endsOn ?? null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<PickProblem | null>(null);
  const [dating, setDating] = useState(false);
  if (id !== undefined && !saved) return <Redirect href="/" />;
  if (own && !open) {
    // What was added so far is kept.
    return (
      <TaskScreen room="digital" title="Locked">
        <Locked />
      </TaskScreen>
    );
  }

  const add = async (pick: () => Promise<Picked>) => {
    Keyboard.dismiss();
    setProblem(null);
    setBusy(true);
    try {
      const picked = await withoutLocking(pick);
      setPages((now) => [...now, ...picked.pages].slice(0, MOST_PAGES));
      setProblem(picked.problem ?? null);
    } catch {
      setProblem('failed');
    }
    setBusy(false);
  };
  const choose = (next: string) => {
    setName(next);
    // The insurance paper most likely ends with the insurance.
    const match = dues.find((d) => d.name.toLowerCase() === next.toLowerCase());
    if (match) setDue(match.id);
  };
  const save = async () => {
    if (own && endsOn) await askToNotify();
    const paperId = savePaper(
      db,
      { name, thingId, issueId, dueId, endsOn: own ? endsOn : null },
      pages,
      id,
    );
    if (id === undefined) router.replace({ pathname: '/paper', params: { id: String(paperId) } });
    else goBack();
  };

  const full = pages.length >= MOST_PAGES;
  return (
    <FormScreen
      room={thingId !== null ? 'household' : issueId !== null ? 'health' : 'digital'}
      title={id === undefined ? 'Add a paper' : 'Change paper'}
      saveLabel="Save paper"
      missing={
        busy
          ? 'Reading it…'
          : pages.length === 0
            ? 'Add a page first.'
            : !name.trim()
              ? 'Say what it is.'
              : null
      }
      onSave={save}
    >
      {!full && (
        <View className="flex-row gap-2">
          <Way icon="camera" label="Take a photo" disabled={busy} onPress={() => add(takePhoto)} />
          <Way icon="picture" label="Pick photos" disabled={busy} onPress={() => add(pickPhotos)} />
          {canPickPdf && (
            <Way icon="document" label="Pick a PDF" disabled={busy} onPress={() => add(pickPdf)} />
          )}
        </View>
      )}
      {problem && (
        <Text
          accessibilityLiveRegion="assertive"
          className="px-1 text-sub font-semibold text-alert"
        >
          {problems[problem]}
        </Text>
      )}
      {(pages.length > 0 || busy) && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-3"
        >
          {pages.map((page, i) => (
            <PageTile
              key={`${i}:${page.thumb.length}`}
              page={page}
              number={i + 1}
              onRemove={() => setPages(pages.filter((_, j) => j !== i))}
            />
          ))}
          {busy && (
            <View className="h-[140px] w-[104px] items-center justify-center">
              <ActivityIndicator accessibilityLabel="Reading it" color={colors.foreground} />
            </View>
          )}
        </ScrollView>
      )}
      {full && (
        <Text className="px-1 text-sub text-muted">
          A paper can have {MOST_PAGES} pages. Add another paper for the rest.
        </Text>
      )}

      <Section label="What is it?">
        <Wrap>
          {usualNames(thing?.kind ?? null, issueId).map((n) => (
            <Chip key={n} label={n} on={name === n} role="radio" onPress={() => choose(n)} />
          ))}
        </Wrap>
      </Section>
      <Field label="Name" value={name} onChange={setName} placeholder="What you call it" />

      {dues.length > 0 && (
        <Section label="Does it end with one of these?">
          <Wrap>
            {[{ id: null, name: 'No' }, ...dues].map((d) => (
              <Chip
                key={d.id}
                label={d.name}
                on={d.id === dueId}
                role="radio"
                onPress={() => setDue(d.id)}
              />
            ))}
          </Wrap>
        </Section>
      )}
      {own && (
        <>
          <ValueRow
            label="Ends on"
            value={endsOn ? formatDayFrom(endsOn, today) : 'It doesn’t'}
            onPress={() => {
              Keyboard.dismiss();
              setDating(true);
            }}
          />
          {endsOn && (
            <View className="flex-row">
              <Chip
                label="It doesn’t end"
                on={false}
                role="checkbox"
                onPress={() => setEndsOn(null)}
              />
            </View>
          )}
        </>
      )}
      <Text className="px-1 text-sub text-muted">
        Pages are kept inside Nilayam, encrypted.{' '}
        {own && endsOn ? 'You’ll hear a month before it ends. ' : ''}
        Your gallery stays as it is.
      </Text>
      {id !== undefined && (
        <View className="pt-3">
          <DeleteButton
            label="Delete this paper"
            onDelete={() => {
              // Past the paper itself, which is gone.
              router.dismiss(2);
              deletePaper(db, id);
            }}
          />
        </View>
      )}
      <DateSheet
        key={String(dating)}
        open={dating}
        title="When does it end?"
        value={endsOn ?? today}
        onClose={() => setDating(false)}
        onSave={(day) => {
          setEndsOn(day);
          setDating(false);
        }}
      />
    </FormScreen>
  );
}

type WayProps = {
  icon: IconName;
  label: string;
  disabled: boolean;
  onPress: () => void;
};

function Way({ icon, label, disabled, onPress }: WayProps) {
  const { tint } = useRoom();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{ backgroundColor: tint }}
      className={`min-h-[84px] flex-1 items-center justify-center gap-1.5 rounded-[18px] px-1 active:opacity-70 ${disabled ? 'opacity-50' : ''}`}
    >
      <Icon name={icon} size={27} />
      <Text className="text-center font-semibold text-sub text-foreground">{label}</Text>
    </Pressable>
  );
}

function PageTile({
  page,
  number,
  onRemove,
}: {
  page: Page;
  number: number;
  onRemove: () => void;
}) {
  const { tint } = useRoom();
  return (
    <View className="items-center gap-1">
      <Image
        accessibilityLabel={`Page ${number}`}
        source={toImage(page.thumb)}
        resizeMode="contain"
        style={{
          width: 104,
          height: 140,
          borderRadius: 12,
          backgroundColor: tint,
        }}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove page ${number}`}
        onPress={onRemove}
        className="min-h-11 justify-center px-3 active:opacity-60"
      >
        <Text className="font-semibold text-sub text-foreground">Remove</Text>
      </Pressable>
    </View>
  );
}
