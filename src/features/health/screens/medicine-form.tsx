import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import {
  addDays,
  countDays,
  daysBetween,
  EVERY_DAY,
  formatDayFrom,
  formatTime,
} from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { DateSheet } from '@/shared/ui/date-sheet';
import { Choices, DeleteButton, Field, FormScreen, Section, ValueRow, Wrap } from '@/shared/ui/form';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { goBack } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';
import { TimeSheet } from '@/shared/ui/time-sheet';
import { ToggleRow } from '@/shared/ui/toggle';
import { WeekdayPicker } from '@/shared/ui/weekday-picker';

import { StockFields } from '../components/stock-fields';
import { FOOD_TIMINGS } from '../constants';
import { getIssues } from '../issues';
import { foodLabels, lastDay, listTimes } from '../labels';
import {
  deleteMedicine,
  getMedicines,
  isFinished,
  type MedicineInput,
} from '../medicines';
import { getStocks, saveWithStock } from '../stock';
import { draftOf, readDraft, type StockDraft } from '../stock-draft';

const foods = FOOD_TIMINGS.map((value) => ({ value, label: foodLabels[value].replace(' food', '') }));
const USUAL_TIMES = [8 * 60 + 30, 13 * 60 + 30, 20 * 60 + 30];
const COURSES = [3, 5, 7];

export function MedicineForm({ id, issueId }: { id?: number; issueId?: number }) {
  const db = useDb();
  const today = useToday();
  const [saved] = useState(() => getMedicines(db).find((m) => m.id === id));
  // Issues you still have, and the one it is already linked to.
  const [issues] = useState(() =>
    getIssues(db).filter((i) => !i.endedOn || i.id === saved?.issueId),
  );
  const [medicine, setMedicine] = useState<MedicineInput>(
    saved ?? {
      name: '',
      dose: '',
      issueId: issues.some((i) => i.id === issueId) ? (issueId ?? null) : null,
      food: 'any',
      startsOn: today,
      endsOn: null,
      daysMask: EVERY_DAY,
      remind: true,
      times: [],
    },
  );
  // Asked again each time, because buying more is a screen of its own.
  const stocked = useQuery((d) => getStocks(d, today).find((s) => s.medicine.id === id));
  const [draft, setDraft] = useState<StockDraft>(() => draftOf(stocked?.stock));
  const [addedAt] = useState(() => Math.floor(Date.now() / 1000));
  // How long to take it is never guessed.
  const [lengthChosen, setLengthChosen] = useState(saved !== undefined);
  const [sheet, setSheet] = useState<'time' | 'startsOn' | 'endsOn' | null>(null);
  // A new key each time one opens, so the sheet starts from the current value.
  const [opened, setOpened] = useState(0);
  const [picking, setPicking] = useState<'startsOn' | 'endsOn'>('startsOn');

  if (id !== undefined && !saved) return <Redirect href="/health" />;

  const { startsOn, endsOn, times } = medicine;
  const change = (next: Partial<MedicineInput>) => setMedicine((m) => ({ ...m, ...next }));
  const openSheet = (which: NonNullable<typeof sheet>) => {
    Keyboard.dismiss();
    if (which !== 'time') setPicking(which);
    setOpened((n) => n + 1);
    setSheet(which);
  };
  const toggleTime = (time: number) =>
    change({
      times: times.includes(time)
        ? times.filter((t) => t !== time)
        : [...times, time].sort((a, b) => a - b),
    });
  const setLength = (last: string | null) => {
    setLengthChosen(true);
    change({ endsOn: last });
  };

  const course = endsOn ? daysBetween(startsOn, endsOn) + 1 : null;
  const custom = lengthChosen && course !== null && !COURSES.includes(course);
  const missing = !medicine.name.trim()
    ? 'Add the medicine’s name.'
    : !medicine.dose.trim()
      ? 'Add how much to take.'
      : times.length === 0
        ? 'Choose at least one time.'
        : !lengthChosen
          ? 'Choose how long to take it.'
          : endsOn === null
            ? readDraft(draft, medicine.dose).missing
            : null;

  const save = (values: MedicineInput = medicine) => {
    const { name, dose, food, daysMask, remind } = values;
    saveWithStock(
      db,
      {
        name,
        dose,
        food,
        daysMask,
        remind,
        issueId: values.issueId,
        startsOn: values.startsOn,
        endsOn: values.endsOn,
        times: values.times,
      },
      (values.endsOn === null && readDraft(draft, dose).stock) || 'off',
      Date.now(),
      id,
    );
    goBack();
  };

  return (
    <FormScreen
      room="health"
      title={id ? 'Medicine' : 'Add a medicine'}
      saveLabel="Save medicine"
      missing={missing}
      onSave={() => save()}
    >
      <View className="flex-row gap-2">
        <Field
          label="Name"
          value={medicine.name}
          onChange={(name) => change({ name })}
          placeholder="As on the pack"
          className="flex-1"
        />
        <Field
          label="Dose"
          value={medicine.dose}
          onChange={(dose) => change({ dose })}
          placeholder="Such as 10 ml"
          className="flex-1"
        />
      </View>
      <Section label="When do you take it?">
        <Wrap>
          {[...new Set([...USUAL_TIMES, ...times])]
            .sort((a, b) => a - b)
            .map((time) => {
              const on = times.includes(time);
              return (
                <Chip
                  key={time}
                  label={formatTime(time)}
                  on={on}
                  role="checkbox"
                  onPress={() => toggleTime(time)}
                />
              );
            })}
          <Button label="Another time" size="small" onPress={() => openSheet('time')} />
        </Wrap>
      </Section>
      <Section label="With food?">
        <Choices
          label="With food?"
          options={foods}
          wide
          value={medicine.food}
          onChange={(food) => change({ food })}
        />
      </Section>
      <Section
        label="For how long?"
        hint={
          lengthChosen && endsOn ? `Last day is ${formatDayFrom(endsOn, today)}` : undefined
        }
      >
        <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-x-2 gap-y-2.5">
          {[
            { label: 'Ongoing', on: lengthChosen && endsOn === null, press: () => setLength(null) },
            ...COURSES.map((n) => ({
              label: `${n} days`,
              on: lengthChosen && course === n,
              press: () => setLength(lastDay(startsOn, n)),
            })),
            { label: 'Until a date', on: custom, press: () => openSheet('endsOn') },
          ].map(({ label, on, press }) => (
            <Chip
              key={label}
              label={label}
              on={on}
              role="radio"
              onPress={press}
            />
          ))}
        </View>
      </Section>
      {lengthChosen && endsOn === null && (
        <StockFields
          draft={draft}
          onChange={setDraft}
          medicine={{
            ...medicine,
            id: id ?? 0,
            createdAt: saved?.createdAt ?? addedAt,
            issueName: null,
          }}
          saved={stocked}
          today={today}
        />
      )}
      <ValueRow
        label="First day"
        value={startsOn === today ? 'Today' : formatDayFrom(startsOn, today)}
        onPress={() => openSheet('startsOn')}
      />
      <Section
        label="On which days?"
        hint={countDays(medicine.daysMask) === 7 ? 'Every day' : 'Only the days marked'}
      >
        <WeekdayPicker
          label="Take it"
          value={medicine.daysMask}
          onChange={(daysMask) => change({ daysMask })}
        />
      </Section>
      {issues.length > 0 && (
        <Section label="What is it for?">
          <Choices
            label="What is it for?"
            options={[
              ...issues.map((i) => ({ value: String(i.id), label: i.name })),
              { value: 'none', label: 'Something else' },
            ]}
            value={medicine.issueId === null ? 'none' : String(medicine.issueId)}
            onChange={(value) => change({ issueId: value === 'none' ? null : Number(value) })}
          />
        </Section>
      )}

      <ToggleRow
        label="Remind me"
        detail={medicine.remind ? times.length > 0 ? `At ${listTimes(times)}` : 'At each time you take it' : 'No reminder to take this one'}
        value={medicine.remind}
        plain
        onChange={(remind) => change({ remind })}
      />
      {saved && id !== undefined && (
        <View className="gap-2.5 pt-3">
          {!isFinished(saved, today) && (
            <>
              <Text className="text-sub text-muted">
                Check with your doctor before stopping a medicine early.
              </Text>
              <Button
                label="I’ve stopped taking it"
                onPress={() => save({ ...saved, endsOn: addDays(today, -1) })}
              />
            </>
          )}
          <DeleteButton
            label="Delete with its history"
            onDelete={() => {
              deleteMedicine(db, id);
              goBack();
            }}
          />
        </View>
      )}

      <TimeSheet
        key={`time:${opened}`}
        open={sheet === 'time'}
        name="Take it"
        value={9 * 60}
        onClose={() => setSheet(null)}
        onSave={(time) => {
          if (!times.includes(time)) toggleTime(time);
          setSheet(null);
        }}
      />
      <DateSheet
        key={`date:${opened}`}
        open={sheet === picking}
        title={picking === 'startsOn' ? 'First day' : 'Last day'}
        value={medicine[picking] ?? startsOn}
        min={picking === 'endsOn' ? startsOn : undefined}
        onClose={() => setSheet(null)}
        onSave={(day) => {
          if (picking === 'endsOn') setLength(day);
          // Moving the first day keeps the length of the course.
          else change({ startsOn: day, endsOn: endsOn && addDays(endsOn, daysBetween(startsOn, day)) });
          setSheet(null);
        }}
      />
    </FormScreen>
  );
}
