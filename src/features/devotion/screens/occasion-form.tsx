import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { NOTICES } from '@/features/household/constants';
import { useDb } from '@/shared/db/provider';
import { formatDayFrom, formatTime } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { askToNotify } from '@/shared/notifications/device';
import { Chip } from '@/shared/ui/chip';
import { DateSheet } from '@/shared/ui/date-sheet';
import { DeleteButton, Field, FormScreen, Section, ValueRow, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';
import { TimeSheet } from '@/shared/ui/time-sheet';

import { deleteOccasion, getOccasion, saveOccasion } from '../occasions';

const MORNING = 600;

export function OccasionForm({ id }: { id?: number }) {
  const db = useDb();
  const today = useToday();
  const [saved] = useState(() => (id === undefined ? undefined : getOccasion(db, id)));
  const [name, setName] = useState(saved?.name ?? '');
  // One that has passed is opened to give it its next date.
  const [day, setDay] = useState(saved && saved.day >= today ? saved.day : null);
  const [minuteOfDay, setMinute] = useState(saved?.minuteOfDay ?? null);
  const [notices, setNotices] = useState(saved?.notices ?? 3);
  const [note, setNote] = useState(saved?.note ?? '');
  const [sheet, setSheet] = useState<'date' | 'time' | null>(null);
  if (id !== undefined && !saved) {
    return <Redirect href={{ pathname: '/household', params: { tab: 'devotion' } }} />;
  }
  const show = (which: 'date' | 'time') => {
    Keyboard.dismiss();
    setSheet(which);
  };
  return (
    <FormScreen
      room="devotion"
      title={id === undefined ? 'A festival or a pooja' : 'Change it'}
      saveLabel="Save"
      missing={!name.trim() ? 'Say what it is.' : day === null ? 'Choose the date.' : null}
      onSave={async () => {
        if (day === null) return;
        if (notices > 0) await askToNotify();
        saveOccasion(db, { name, day, minuteOfDay, notices, note }, id);
        goBack();
      }}
    >
      <Field
        label="What is it?"
        value={name}
        onChange={setName}
        placeholder="Such as pooja at home"
      />
      <ValueRow
        label="Date"
        value={day ? formatDayFrom(day, today) : 'Choose'}
        onPress={() => show('date')}
      />
      <ValueRow
        label="Time"
        value={minuteOfDay === null ? 'All day' : formatTime(minuteOfDay)}
        onPress={() => show('time')}
      />
      {minuteOfDay !== null && (
        <View className="flex-row">
          <Chip label="All day" on={false} role="checkbox" onPress={() => setMinute(null)} />
        </View>
      )}
      <Section
        label="Remind me"
        hint={notices === 0 ? 'No reminders for this one' : 'At 8:00 in the morning'}
      >
        <Wrap>
          {NOTICES.map(({ bit, label }) => (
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
      <Field
        label="Note, if you want one"
        value={note}
        onChange={setNote}
        placeholder="Such as what to buy"
        multiline
      />
      <Text className="px-1 text-sub text-muted">
        Many festivals move each year, so once it has passed you can set its next date here.
      </Text>
      {id !== undefined && (
        <View className="pt-3">
          <DeleteButton
            label="Delete this"
            onDelete={() => {
              deleteOccasion(db, id);
              goBack();
            }}
          />
        </View>
      )}
      <DateSheet
        key={`date:${sheet}`}
        open={sheet === 'date'}
        title="Which day?"
        value={day ?? today}
        min={today}
        onClose={() => setSheet(null)}
        onSave={(next) => {
          setDay(next);
          setSheet(null);
        }}
      />
      <TimeSheet
        key={`time:${sheet}`}
        open={sheet === 'time'}
        name="It starts"
        value={minuteOfDay ?? MORNING}
        onClose={() => setSheet(null)}
        onSave={(minute) => {
          setMinute(minute);
          setSheet(null);
        }}
      />
    </FormScreen>
  );
}
