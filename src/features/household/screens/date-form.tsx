import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { getReminderSettings } from '@/features/reminders/settings';
import { useDb } from '@/shared/db/provider';
import { formatTime } from '@/shared/lib/dates';
import { readDay, typeDay } from '@/shared/lib/typed-date';
import { useToday } from '@/shared/lib/use-today';
import { askToNotify } from '@/shared/notifications/device';
import { DayField } from '@/shared/ui/day-field';
import { Choices, DeleteButton, Field, FormScreen, Section, ValueRow, Wrap } from '@/shared/ui/form';
import { Chip } from '@/shared/ui/chip';
import { goBack } from '@/shared/ui/screen-header';
import { TimeSheet } from '@/shared/ui/time-sheet';

import { getContacts } from '../contacts';
import { DATE_KINDS, NOTICES, type DateKind } from '../constants';
import { deleteSpecialDate, getSpecialDates, saveSpecialDate } from '../dates';

const kindLabels: Record<DateKind, string> = {
  birthday: 'Birthday',
  anniversary: 'Anniversary',
  other: 'Something else',
  remembrance: 'Remembered',
};
// Set on the page of someone who has passed away, not here.
const kinds = DATE_KINDS.filter((k) => k !== 'remembrance').map((value) => ({ value, label: kindLabels[value] }));
const FIRST_YEAR = 1900;

export function DateForm({ id, contact }: { id?: number; contact?: number }) {
  const db = useDb();
  const today = useToday();
  const [saved] = useState(() => getSpecialDates(db).find((d) => d.id === id));
  const [people] = useState(() => getContacts(db).filter((c) => c.group === 'people'));
  const whose = people.find((p) => p.id === contact);
  const [name, setName] = useState(saved?.name ?? whose?.name ?? '');
  const [kind, setKind] = useState<DateKind>(saved?.kind ?? 'birthday');
  /** Without a year to count from. */
  const ageless = kind === 'other' || kind === 'remembrance';
  const [typed, setTyped] = useState(saved ? typeDay(saved) : '');
  const [notices, setNotices] = useState(saved?.notices ?? 1);
  const [minuteOfDay, setMinute] = useState(saved?.minuteOfDay ?? 540);
  const [contactId, setContact] = useState(saved?.contactId ?? whose?.id ?? null);
  const [sheet, setSheet] = useState<'date' | 'time' | null>(null);
  // A new key each time one opens, so the sheet starts from the current value.
  const [opened, setOpened] = useState(0);

  if (id !== undefined && !saved) return <Redirect href="/household" />;

  const openSheet = (which: 'date' | 'time') => {
    Keyboard.dismiss();
    setOpened((n) => n + 1);
    setSheet(which);
  };
  const thisYear = Number(today.slice(0, 4));
  const years = [FIRST_YEAR, thisYear] as const;
  const on = readDay(typed, ...years);
  const missing = !name.trim()
    ? ageless
      ? 'Say what it is.'
      : 'Say who it is for.'
    : !on
      ? typed === ''
        ? 'Type the date.'
        : 'Check the date.'
      : null;

  const save = async () => {
    if (!on) return;
    if (notices > 0 && getReminderSettings(db).dates) await askToNotify();
    saveSpecialDate(
      db,
      {
        name,
        kind,
        month: on.month,
        day: on.day,
        year: ageless ? null : on.year,
        notices,
        minuteOfDay,
        contactId: kind === 'other' ? null : contactId,
      },
      id,
    );
    goBack();
  };

  return (
    <FormScreen
      room="people"
      title={id ? kindLabels[kind] : 'Add a date'}
      saveLabel="Save date"
      missing={missing}
      onSave={save}
    >
      {kind !== 'remembrance' && (
        <Section label="What is it?">
          <Choices label="What is it?" options={kinds} value={kind} onChange={setKind} />
        </Section>
      )}
      <Field
        label={ageless ? 'What is it called?' : 'Who is it for?'}
        value={name}
        onChange={setName}
        placeholder={ageless ? 'Such as moving day' : 'A name'}
      />
      {!ageless && people.length > 0 && (
        <Section label="Are they one of your people?" hint="Then you can call them on the day.">
          <Wrap>
            {people.map((p) => (
              <Chip
                key={p.id}
                label={p.name}
                on={p.id === contactId}
                role="checkbox"
                onPress={() => {
                  setContact(p.id === contactId ? null : p.id);
                  if (!name.trim()) setName(p.name);
                }}
              />
            ))}
          </Wrap>
        </Section>
      )}
      <DayField
        label={kind === 'birthday' ? 'Date of birth' : 'Date'}
        value={typed}
        onChange={setTyped}
        years={years}
        yearless={ageless}
      />
      <Section label="Remind me" hint={notices === 0 ? 'No reminders for this one' : undefined}>
        <Wrap>
          {NOTICES.map(({ bit, label }) => {
            const chosen = (notices & bit) !== 0;
            return (
              <Chip
                key={bit}
                label={label}
                on={chosen}
                role="checkbox"
                onPress={() => setNotices(notices ^ bit)}
              />
            );
          })}
        </Wrap>
      </Section>
      {notices > 0 && (
        <ValueRow label="At" value={formatTime(minuteOfDay)} onPress={() => openSheet('time')} />
      )}
      {id !== undefined && (
        <View className="pt-3">
          <DeleteButton
            label="Delete this date"
            onDelete={() => {
              deleteSpecialDate(db, id);
              goBack();
            }}
          />
        </View>
      )}
      <TimeSheet
        key={`time:${opened}`}
        open={sheet === 'time'}
        name="Remind me"
        value={minuteOfDay}
        onClose={() => setSheet(null)}
        onSave={(time) => {
          setMinute(time);
          setSheet(null);
        }}
      />
    </FormScreen>
  );
}
