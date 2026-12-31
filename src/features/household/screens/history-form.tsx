import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { formatDayFrom, sameDayMonths } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { Chip } from '@/shared/ui/chip';
import { DateSheet } from '@/shared/ui/date-sheet';
import { DeleteButton, Field, FormScreen, Section, ValueRow, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';

import { doneWord } from '../catalogue';
import {
  addEntry,
  changeEntry,
  deleteEntry,
  finishDue,
  getDue,
  getEntry,
  getThing,
  nextDueDate,
} from '../things';

type Props = {
  thing?: number;
  /** What has just been dealt with. It then moves to its next date. */
  due?: number;
  /** One to change. */
  id?: number;
};

export function HistoryForm({ thing: thingId, due: dueId, id }: Props) {
  const db = useDb();
  const today = useToday();
  const [saved] = useState(() => (id === undefined ? undefined : getEntry(db, id)));
  const [due] = useState(() => (dueId === undefined ? undefined : getDue(db, dueId)));
  const [thing] = useState(() => {
    const about = saved?.thingId ?? due?.thingId ?? thingId;
    return about === undefined ? undefined : getThing(db, about);
  });
  const [name, setName] = useState(saved?.name ?? due?.name ?? '');
  const [day, setDay] = useState(saved?.day ?? today);
  const [rupees, setRupees] = useState(
    saved?.cost == null ? '' : String(Math.round(saved.cost / 100)),
  );
  const [note, setNote] = useState(saved?.note ?? '');
  // Undefined follows the usual gap, even when the day it was done changes.
  const [picked, setPicked] = useState<string | null | undefined>(undefined);
  const [sheet, setSheet] = useState<'day' | 'next' | null>(null);
  if (!thing || (id !== undefined && !saved) || (dueId !== undefined && !due)) {
    return <Redirect href="/household" />;
  }

  const usual = due?.everyMonths ? nextDueDate(due.endsOn, due.everyMonths, day) : null;
  const next = picked === undefined ? usual : picked;
  const open = (which: 'day' | 'next') => {
    Keyboard.dismiss();
    setSheet(which);
  };

  const save = () => {
    const entry = { name, day, cost: rupees === '' ? null : Number(rupees) * 100, note, kind: saved?.kind ?? null };
    if (id !== undefined) changeEntry(db, id, entry);
    else if (due) finishDue(db, due, entry, next);
    else addEntry(db, thing.id, entry);
    goBack();
  };

  return (
    <FormScreen
      room="household"
      title={due ? `${due.name} ${doneWord(due.name)?.toLowerCase() ?? ''}` : id ? 'Change this' : thing.name}
      saveLabel="Save"
      missing={name.trim() ? null : 'Say what was done.'}
      onSave={save}
    >
      {!due && (
        <Field label="What was done?" value={name} onChange={setName} placeholder="Such as new tyres" />
      )}
      <ValueRow
        label="When?"
        value={day === today ? 'Today' : formatDayFrom(day, today)}
        onPress={() => open('day')}
      />
      {due && (
        <>
          <ValueRow
            label="Next due on"
            value={next ? formatDayFrom(next, today) : 'Not again'}
            onPress={() => open('next')}
          />
          <Section label="Or choose">
            <Wrap>
              {[6, 12].map((months) => {
                const on = nextDueDate(due.endsOn, months, day);
                return (
                  <Chip
                    key={months}
                    label={months === 6 ? 'In 6 months' : 'In a year'}
                    on={next === on}
                    role="radio"
                    onPress={() => setPicked(on)}
                  />
                );
              })}
              <Chip label="Not again" on={next === null} role="radio" onPress={() => setPicked(null)} />
            </Wrap>
          </Section>
        </>
      )}
      <Field
        label="What did it cost, in rupees?"
        value={rupees}
        onChange={(text) => setRupees(text.replace(/\D/g, '').slice(0, 9))}
        placeholder="Leave empty if you don’t know"
        number
      />
      <Field
        label="Note, if you want one"
        value={note}
        onChange={setNote}
        placeholder="Such as who did it"
        multiline
      />
      {id !== undefined && (
        <View className="pt-3">
          <DeleteButton
            label="Delete this"
            onDelete={() => {
              deleteEntry(db, id);
              goBack();
            }}
          />
        </View>
      )}
      <DateSheet
        key={sheet}
        open={sheet !== null}
        title={sheet === 'next' ? 'When is it next due?' : 'When was it done?'}
        value={sheet === 'next' ? (next ?? sameDayMonths(day, 12)) : day}
        max={sheet === 'day' ? today : undefined}
        min={sheet === 'next' ? today : undefined}
        onClose={() => setSheet(null)}
        onSave={(chosen) => {
          if (sheet === 'next') setPicked(chosen);
          else setDay(chosen);
          setSheet(null);
        }}
      />
    </FormScreen>
  );
}
