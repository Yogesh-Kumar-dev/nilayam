import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { Locked } from '@/features/digital/components/locked';
import { useVault, withoutLocking } from '@/features/digital/vault';
import { getDues, getThing } from '@/features/household/things';
import { useDb } from '@/shared/db/provider';
import { formatDayFrom } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { askToNotify } from '@/shared/notifications/device';
import { PagePicker } from '@/shared/papers/page-picker';
import { MOST_PAGES, type Page } from '@/shared/papers/types';
import { Chip } from '@/shared/ui/chip';
import { DateSheet } from '@/shared/ui/date-sheet';
import { DeleteButton, Field, FormScreen, Section, ValueRow, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';

import { clearSharedPages, useSharedPages } from '../shared-pages';
import { deletePaper, getPages, getPaper, isOwn, savePaper, usualNames } from '../papers';

type Props = {
  id?: number;
  thing?: number;
  issue?: number;
  /** Starts with the pages another app sent. */
  shared?: boolean;
};

export function PaperForm({ id, thing: thingParam, issue: issueParam, shared }: Props) {
  const db = useDb();
  const today = useToday();
  const open = useVault((s) => s.open);
  const [saved] = useState(() => (id === undefined ? undefined : getPaper(db, id)));
  const thingId = saved ? saved.thingId : (thingParam ?? null);
  const issueId = saved ? saved.issueId : (issueParam ?? null);
  const own = isOwn({ thingId, issueId });
  const [thing] = useState(() => (thingId === null ? undefined : getThing(db, thingId)));
  const [dues] = useState(() => (thingId === null ? [] : getDues(db, thingId)));
  const [pages, setPages] = useState<Page[]>(() =>
    id !== undefined ? getPages(db, id) : shared ? useSharedPages.getState().pages : [],
  );
  const [name, setName] = useState(saved?.name ?? '');
  const [dueId, setDue] = useState(saved?.dueId ?? null);
  const [endsOn, setEndsOn] = useState(saved?.endsOn ?? null);
  const [busy, setBusy] = useState(false);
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
    if (shared) clearSharedPages();
    if (id === undefined) router.replace({ pathname: '/paper', params: { id: String(paperId) } });
    else goBack();
  };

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
      <PagePicker
        pages={pages}
        onChange={setPages}
        onBusy={setBusy}
        most={MOST_PAGES}
        full={`A paper can have ${MOST_PAGES} pages. Add another paper for the rest.`}
        around={withoutLocking}
      />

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
