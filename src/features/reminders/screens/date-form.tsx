import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { formatDay, formatTime } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { askToNotify } from '@/shared/notifications/device';
import { DateSheet } from '@/shared/ui/date-sheet';
import { Choices, DeleteButton, Field, FormScreen, Section, ValueRow } from '@/shared/ui/form';
import { Pill } from '@/shared/ui/pill';
import { goBack } from '@/shared/ui/screen-header';
import { TimeSheet } from '@/shared/ui/time-sheet';

import { DATE_KINDS, NOTICES, type DateKind } from '../constants';
import { deleteSpecialDate, getSpecialDates, nextOn, saveSpecialDate } from '../dates';
import { getReminderSettings } from '../settings';

const kindLabels: Record<DateKind, string> = {
  birthday: 'Birthday',
  anniversary: 'Anniversary',
  other: 'Something else',
};
const kinds = DATE_KINDS.map((value) => ({ value, label: kindLabels[value] }));
const FIRST_YEAR = 1900;

export function DateForm({ id }: { id?: number }) {
  const db = useDb();
  const today = useToday();
  const [saved] = useState(() => getSpecialDates(db).find((d) => d.id === id));
  const [name, setName] = useState(saved?.name ?? '');
  const [kind, setKind] = useState<DateKind>(saved?.kind ?? 'birthday');
  const [on, setOn] = useState<string | null>(saved ? nextOn(saved, today) : null);
  const [year, setYear] = useState(saved?.year ? String(saved.year) : '');
  const [notices, setNotices] = useState(saved?.notices ?? 1);
  const [minuteOfDay, setMinute] = useState(saved?.minuteOfDay ?? 540);
  const [sheet, setSheet] = useState<'date' | 'time' | null>(null);
  // A new key each time one opens, so the sheet starts from the current value.
  const [opened, setOpened] = useState(0);

  if (id !== undefined && !saved) return <Redirect href="/reminders" />;

  const openSheet = (which: 'date' | 'time') => {
    Keyboard.dismiss();
    setOpened((n) => n + 1);
    setSheet(which);
  };
  const thisYear = Number(today.slice(0, 4));
  const yearIsRight =
    kind === 'other' ||
    year === '' ||
    (/^\d{4}$/.test(year) && Number(year) >= FIRST_YEAR && Number(year) <= thisYear);
  const missing = !name.trim()
    ? kind === 'other'
      ? 'Say what it is.'
      : 'Say who it is for.'
    : !on
      ? 'Choose the date.'
      : !yearIsRight
        ? `The year must be between ${FIRST_YEAR} and ${thisYear}.`
        : null;

  const save = async () => {
    if (!on) return;
    const [, month, day] = on.split('-').map(Number);
    // The calendar can't show 29 February most years, so keep it if it wasn't changed.
    const same = saved && on === nextOn(saved, today);
    if (notices > 0 && getReminderSettings(db).dates) await askToNotify();
    saveSpecialDate(
      db,
      {
        name,
        kind,
        month: same ? saved.month : month,
        day: same ? saved.day : day,
        year: kind === 'other' || year === '' ? null : Number(year),
        notices,
        minuteOfDay,
      },
      id,
    );
    goBack();
  };

  return (
    <FormScreen
      title={id ? kindLabels[kind] : 'Add a date'}
      saveLabel="Save"
      missing={missing}
      onSave={save}
    >
      <Section label="What is it?">
        <Choices label="What is it?" options={kinds} value={kind} onChange={setKind} />
      </Section>
      <Field
        label={kind === 'other' ? 'What is it called?' : 'Who is it for?'}
        value={name}
        onChange={setName}
        placeholder={kind === 'other' ? 'Such as renew insurance' : 'A name'}
      />
      <ValueRow label="Date" value={on ? formatDay(on) : 'Choose'} onPress={() => openSheet('date')} />
      {kind !== 'other' && (
        <Field
          label={kind === 'birthday' ? 'Year of birth, if you know it' : 'Year it began, if you know it'}
          value={year}
          onChange={(text) => setYear(text.replace(/\D/g, '').slice(0, 4))}
          placeholder="Such as 1998"
          number
        />
      )}
      <Section label="Remind me" hint={notices === 0 ? 'No reminders for this one' : undefined}>
        <View className="flex-row flex-wrap gap-x-2 gap-y-2.5">
          {NOTICES.map(({ bit, label }) => {
            const chosen = (notices & bit) !== 0;
            return (
              <Pill
                key={bit}
                label={label}
                size="small"
                filled={chosen}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: chosen }}
                onPress={() => setNotices(notices ^ bit)}
              />
            );
          })}
        </View>
      </Section>
      {notices > 0 && (
        <ValueRow label="At" value={formatTime(minuteOfDay)} onPress={() => openSheet('time')} />
      )}
      {id !== undefined && (
        <View className="p-4">
          <DeleteButton
            label="Delete this date"
            onDelete={() => {
              deleteSpecialDate(db, id);
              goBack();
            }}
          />
        </View>
      )}
      <DateSheet
        key={`date:${opened}`}
        open={sheet === 'date'}
        title="Which day?"
        value={on ?? today}
        onClose={() => setSheet(null)}
        onSave={(day) => {
          setOn(day);
          setSheet(null);
        }}
      />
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
