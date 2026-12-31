import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { getReminderSettings } from '@/features/reminders/settings';
import { useDb } from '@/shared/db/provider';
import { formatDayFrom } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { askToNotify } from '@/shared/notifications/device';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { DateSheet } from '@/shared/ui/date-sheet';
import { DeleteButton, Field, FormScreen, Section, ValueRow, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Lines, Tile } from '@/shared/ui/tile';
import { ToggleRow } from '@/shared/ui/toggle';

import { duesFor, willRenew } from '../catalogue';
import { DUE_NOTICES, USUAL_NOTICES } from '../constants';
import { deleteDue, getDue, getDues, getThing, saveDue } from '../things';

const REPEATS = [
  { months: null, label: 'Only once' },
  { months: 1, label: 'Every month' },
  { months: 6, label: 'Every 6 months' },
  { months: 12, label: 'Every year' },
];
const MOST_MONTHS = 60;

export function DueForm({ thing: thingId, id }: { thing?: number; id?: number }) {
  const db = useDb();
  const today = useToday();
  const [thing] = useState(() => (thingId === undefined ? undefined : getThing(db, thingId)));
  const [saved] = useState(() => (id === undefined ? undefined : getDue(db, id)));
  const [suggested] = useState(() => {
    if (!thing || saved) return [];
    const have = getDues(db, thing.id).map((d) => d.name);
    return duesFor(thing.kind, thing.picture).filter((d) => !have.includes(d.name));
  });
  const [name, setName] = useState(saved?.name ?? '');
  const [endsOn, setEndsOn] = useState(saved?.endsOn ?? null);
  const [everyMonths, setEvery] = useState<number | null>(saved ? saved.everyMonths : 12);
  const [other, setOther] = useState(
    saved !== undefined && !REPEATS.some((r) => r.months === saved.everyMonths),
  );
  const [notices, setNotices] = useState(saved?.notices ?? USUAL_NOTICES);
  const [knock, setKnock] = useState(saved?.knock ?? false);
  const [note, setNote] = useState(saved?.note ?? '');
  const [open, setOpen] = useState(false);
  if (!thing || (id !== undefined && !saved)) return <Redirect href="/household" />;

  // A warranty just ends, so there is nothing to repeat.
  const renews = willRenew(name);
  const save = async () => {
    if (!endsOn) return;
    if (notices > 0 && getReminderSettings(db).dates) await askToNotify();
    saveDue(
      db,
      thing.id,
      { name, endsOn, everyMonths: renews ? everyMonths : null, notices, knock: knock && (notices & 1) !== 0, note },
      id,
    );
    goBack();
  };

  return (
    <FormScreen
      room="household"
      title={id === undefined ? `Due for ${thing.name}` : name}
      saveLabel="Save"
      missing={!name.trim() ? 'Say what is due.' : !endsOn ? 'Choose the date.' : null}
      onSave={save}
    >
      {suggested.length > 0 && (
        <Wrap>
          {suggested.map((due) => (
            <Chip
              key={due.name}
              label={due.name}
              on={name === due.name}
              role="radio"
              onPress={() => {
                setName(due.name);
                setEvery(due.everyMonths);
                setOther(!REPEATS.some((r) => r.months === due.everyMonths));
              }}
            />
          ))}
        </Wrap>
      )}
      <Field label="What is due?" value={name} onChange={setName} placeholder="Such as service" />
      <ValueRow
        label={renews ? 'Next due on' : 'Ends on'}
        value={endsOn ? formatDayFrom(endsOn, today) : 'Choose'}
        onPress={() => {
          Keyboard.dismiss();
          setOpen(true);
        }}
      />

      {renews && (
        <Section label="How often?">
          <Wrap>
            {REPEATS.map((r) => (
              <Chip
                key={r.label}
                label={r.label}
                on={!other && r.months === everyMonths}
                role="radio"
                onPress={() => {
                  setOther(false);
                  setEvery(r.months);
                }}
              />
            ))}
            <Chip
              label="Something else"
              on={other}
              role="radio"
              onPress={() => {
                setOther(true);
                setEvery(everyMonths ?? 3);
              }}
            />
          </Wrap>
          {other && everyMonths !== null && (
            <Tile className="flex-row items-center gap-3 px-3.5 py-2.5">
              <Lines title={everyMonths === 1 ? 'Every month' : `Every ${everyMonths} months`} />
              <Button
                label="−"
                accessibilityLabel="One month less"
                size="small"
                disabled={everyMonths <= 1}
                onPress={() => setEvery(everyMonths - 1)}
              />
              <Button
                label="+"
                accessibilityLabel="One month more"
                size="small"
                disabled={everyMonths >= MOST_MONTHS}
                onPress={() => setEvery(everyMonths + 1)}
              />
            </Tile>
          )}
        </Section>
      )}

      <Section label="Remind me" hint={notices === 0 ? 'No reminders for this one' : 'At 9:00 am'}>
        <Wrap>
          {DUE_NOTICES.map(({ bit, label }) => (
            <Chip
              key={bit}
              label={label}
              on={(notices & bit) !== 0}
              role="checkbox"
              onPress={() => setNotices(notices ^ bit)}
            />
          ))}
        </Wrap>
      </Section>
      {(notices & 1) !== 0 && (
        <ToggleRow
          label="Knock on the day"
          detail="Rings like an alarm until you answer"
          value={knock}
          onChange={setKnock}
        />
      )}
      <Field
        label="Note, if you want one"
        value={note}
        onChange={setNote}
        placeholder="Such as “or at 30,000 km”"
        multiline
      />
      {id !== undefined && (
        <View className="pt-3">
          <DeleteButton
            label="Delete this"
            onDelete={() => {
              deleteDue(db, id);
              goBack();
            }}
          />
        </View>
      )}
      <DateSheet
        key={String(open)}
        open={open}
        title="Which day?"
        value={endsOn ?? today}
        onClose={() => setOpen(false)}
        onSave={(day) => {
          setEndsOn(day);
          setOpen(false);
        }}
      />
    </FormScreen>
  );
}
