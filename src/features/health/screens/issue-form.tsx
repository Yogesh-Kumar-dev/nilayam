import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { ContactRow } from '@/features/household/components/contact-row';
import { getContactsForIssue } from '@/features/household/contacts';
import { PaperStrip } from '@/features/papers/components/paper-strip';
import { getPapers } from '@/features/papers/papers';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { formatDayFrom } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { DateSheet } from '@/shared/ui/date-sheet';
import { Choices, DeleteButton, Field, FormScreen, Section, ValueRow } from '@/shared/ui/form';
import { Button } from '@/shared/ui/button';
import { goBack } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';
import { GroupTitle, Row } from '@/shared/ui/tile';
import { TypedList, useTypedList } from '@/shared/ui/typed-list';

import { ISSUE_KINDS } from '../constants';
import { deleteIssue, getIssues, saveIssue, type IssueInput } from '../issues';
import { describeCourse, describeMedicine, kindLabels } from '../labels';
import { getMedicines } from '../medicines';

const kinds = ISSUE_KINDS.map((value) => ({ value, label: kindLabels[value] }));

export function IssueForm({ id }: { id?: number }) {
  const db = useDb();
  const today = useToday();
  const [saved] = useState(() => getIssues(db).find((i) => i.id === id));
  const [issue, setIssue] = useState<IssueInput>(
    saved ?? {
      name: '',
      kind: 'long',
      startedOn: null,
      endedOn: null,
      note: '',
      foods: [],
    },
  );
  const foods = useTypedList(issue.foods);
  const [picking, setPicking] = useState<'startedOn' | 'endedOn'>('startedOn');
  const [open, setOpen] = useState(false);
  // A new key each time it opens, so the sheet starts from the current value.
  const [opened, setOpened] = useState(0);
  const medicines = useQuery((d) => (id ? getMedicines(d).filter((m) => m.issueId === id) : []));

  const papers = useQuery((d) => (id ? getPapers(d, { thingId: null, issueId: id }) : []));
  const contacts = useQuery((d) => (id ? getContactsForIssue(d, id) : []));

  if (id !== undefined && !saved) return <Redirect href="/health" />;

  const change = (next: Partial<IssueInput>) => setIssue((i) => ({ ...i, ...next }));
  const pick = (which: typeof picking) => {
    Keyboard.dismiss();
    setPicking(which);
    setOpened((n) => n + 1);
    setOpen(true);
  };
  const save = () => {
    const { name, kind, startedOn, endedOn, note } = issue;
    saveIssue(db, { name, kind, startedOn, endedOn, note, foods: foods.all }, id);
    goBack();
  };

  return (
    <FormScreen
      room="health"
      title={id ? 'Health issue' : 'Add a health issue'}
      saveLabel={id ? 'Save changes' : 'Save health issue'}
      missing={issue.name.trim() ? null : 'Give it a name to save it.'}
      onSave={save}
    >
      <Field
        label="What is it?"
        value={issue.name}
        onChange={(name) => change({ name })}
        placeholder="Such as fever or a peanut allergy"
      />
      <Section label="How long does it last?">
        <Choices
          label="How long does it last?"
          options={kinds}
          value={issue.kind}
          wide
          onChange={(kind) =>
            change({ kind, startedOn: issue.startedOn ?? (kind === 'short' ? today : null) })
          }
        />
      </Section>
      <ValueRow
        label="Started"
        value={issue.startedOn ? formatDayFrom(issue.startedOn, today) : 'Not sure'}
        onPress={() => pick('startedOn')}
      />
      {issue.endedOn && (
        <ValueRow
          label="Ended"
          value={formatDayFrom(issue.endedOn, today)}
          onPress={() => pick('endedOn')}
        />
      )}

      <Section label="Foods to avoid" hint="Only if your doctor or your own experience says so.">
        <TypedList list={foods} label="Add a food" placeholder="Such as peanuts or వంకాయ" />
        <Text className="text-sub text-muted">
          Meals reminds whoever cooks. It doesn’t know what goes into your dishes, so it won’t leave
          any out. For one you never want, swipe it away.
        </Text>
      </Section>
      <Field
        label="Notes"
        value={issue.note}
        onChange={(note) => change({ note })}
        placeholder="Anything you want to remember"
        multiline
      />

      {id !== undefined && (
        <>
          <PaperStrip papers={papers} owner={{ thingId: null, issueId: id }} today={today} />
          {medicines.map((m) => (
            <Row
              key={m.id}
              title={m.name}
              lines={[describeMedicine(m)]}
              side={describeCourse(m, today)}
              onPress={() => router.push({ pathname: '/medicine', params: { id: String(m.id) } })}
            />
          ))}
          {contacts.length > 0 && <GroupTitle label="Who to call" />}
          {contacts.map((c) => (
            <ContactRow key={c.id} contact={c} />
          ))}
          <View className="gap-2.5 pt-3">
            {!issue.endedOn && (
              <Button
                label="Add a medicine for this"
                onPress={() =>
                  router.push({ pathname: '/medicine', params: { issue: String(id) } })
                }
              />
            )}
            <Button
              label={issue.endedOn ? 'I have it again' : 'I no longer have this'}
              onPress={() => change({ endedOn: issue.endedOn ? null : today })}
            />
            <DeleteButton
              label="Delete this issue"
              onDelete={() => {
                deleteIssue(db, id);
                goBack();
              }}
            />
          </View>
        </>
      )}
      <DateSheet
        key={opened}
        open={open}
        title={picking === 'startedOn' ? 'When did it start?' : 'When did it end?'}
        value={issue[picking] ?? today}
        min={picking === 'endedOn' ? (issue.startedOn ?? undefined) : undefined}
        max={picking === 'startedOn' ? (issue.endedOn ?? today) : today}
        onClose={() => setOpen(false)}
        onSave={(day) => {
          change({ [picking]: day });
          setOpen(false);
        }}
      />
    </FormScreen>
  );
}
