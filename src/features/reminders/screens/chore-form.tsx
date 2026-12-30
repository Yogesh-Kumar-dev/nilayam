import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { formatDayFrom, formatSpan, formatTime, minutesNow, timeOn } from '@/shared/lib/dates';
import { useMinute } from '@/shared/lib/use-minute';
import { useToday } from '@/shared/lib/use-today';
import { askToNotify } from '@/shared/notifications/device';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { DateSheet } from '@/shared/ui/date-sheet';
import { Choices, DeleteButton, Field, FormScreen, Section, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';
import { TimeSheet } from '@/shared/ui/time-sheet';

import {
  deleteChore,
  describeRepeat,
  finishChore,
  getChore,
  getChores,
  saveChore,
  type ChoreInput,
} from '../chores';
import { ringOptions, type ChoreUnit } from '../constants';
import { getReminderSettings } from '../settings';

const REPEATS: { label: string; unit: ChoreUnit }[] = [
  { label: 'Once', unit: 'once' },
  { label: 'Every day', unit: 'day' },
  { label: 'Every week', unit: 'week' },
  { label: 'Every month', unit: 'month' },
];
const UNITS = [
  { value: 'day', label: 'Days' },
  { value: 'week', label: 'Weeks' },
  { value: 'month', label: 'Months' },
] as const;
const USUAL_MINUTES = [5, 10, 20, 30, 60];

export function ChoreForm({ id }: { id?: number }) {
  const db = useDb();
  const today = useToday();
  const now = useMinute();
  const [saved] = useState(() => (id === undefined ? undefined : getChore(db, id)));
  const [chore, setChore] = useState<ChoreInput>(
    () =>
      saved ?? {
        name: '',
        startsOn: today,
        // The next full hour, so a new chore isn't late as soon as it is saved.
        minuteOfDay: Math.min(23 * 60, (Math.floor(minutesNow() / 60) + 1) * 60),
        unit: 'week',
        every: 1,
        minutes: 20,
        ring: getReminderSettings(db).choreRing,
      },
  );
  const [other, setOther] = useState((saved?.every ?? 1) > 1);
  const [otherLength, setOtherLength] = useState(
    saved !== undefined && !USUAL_MINUTES.includes(saved.minutes),
  );
  const [sheet, setSheet] = useState<'day' | 'time' | null>(null);
  // A new key each time one opens, so the sheet starts from the current value.
  const [opened, setOpened] = useState(0);
  if (id !== undefined && !saved) return <Redirect href="/reminders" />;

  const { name, startsOn, minuteOfDay, unit, every, minutes, ring } = chore;
  const change = (next: Partial<ChoreInput>) => setChore((c) => ({ ...c, ...next }));
  const openSheet = (which: 'day' | 'time') => {
    Keyboard.dismiss();
    setOpened((n) => n + 1);
    setSheet(which);
  };
  const past = !saved && timeOn(startsOn, minuteOfDay) < now;
  const waiting = saved && getChores(db, now).find((c) => c.id === id);
  const canSkip = waiting && ['late', 'due', 'doing'].includes(waiting.state);

  const save = async () => {
    await askToNotify();
    saveChore(db, { name, startsOn, minuteOfDay, unit, every: unit === 'once' ? 1 : every, minutes, ring }, id);
    goBack();
  };

  return (
    <FormScreen
      room="reminders"
      title={id ? 'Change chore' : 'Add a chore'}
      saveLabel="Save chore"
      missing={name.trim() ? null : 'Say what it is.'}
      onSave={save}
    >
      <Field
        label="What is it?"
        value={name}
        onChange={(text) => change({ name: text })}
        placeholder="Such as water the plants"
      />
      <View className="flex-row gap-2">
        <Tile className="flex-1 rounded-2xl px-3.5 py-2.5" onPress={() => openSheet('day')}>
          <Lines above="First day" title={startsOn === today ? 'Today' : formatDayFrom(startsOn, today)} />
        </Tile>
        <Tile className="flex-1 rounded-2xl px-3.5 py-2.5" onPress={() => openSheet('time')}>
          <Lines above="At" title={formatTime(minuteOfDay)} />
        </Tile>
      </View>
      {past && (
        <Text className="px-1 text-sub text-muted">
          That time has passed, so it will wait in your list and knock tomorrow.
        </Text>
      )}

      <Section label="How often?">
        <Wrap>
          {REPEATS.map((r) => (
            <Chip
              key={r.unit}
              label={r.label}
              on={!other && unit === r.unit}
              role="radio"
              onPress={() => {
                setOther(false);
                change({ unit: r.unit, every: 1 });
              }}
            />
          ))}
          <Chip
            label="Something else"
            on={other}
            role="radio"
            onPress={() => {
              setOther(true);
              change({ unit: unit === 'once' ? 'day' : unit, every: Math.max(2, every) });
            }}
          />
        </Wrap>
        {other && (
          <>
            <Choices label="Count in" options={UNITS} value={unit === 'once' ? 'day' : unit} onChange={(u) => change({ unit: u })} wide />
            <Stepper
              title={describeRepeat({ unit, every }).replace(/^e/, 'E')}
              of="the gap"
              value={every}
              min={2}
              max={60}
              step={1}
              onChange={(n) => change({ every: n })}
            />
          </>
        )}
      </Section>

      <Section label="How long does it take?">
        <Wrap>
          {USUAL_MINUTES.map((m) => (
            <Chip
              key={m}
              label={formatSpan(m * 60_000)}
              on={!otherLength && m === minutes}
              role="radio"
              onPress={() => {
                setOtherLength(false);
                change({ minutes: m });
              }}
            />
          ))}
          <Chip label="Other" on={otherLength} role="radio" onPress={() => setOtherLength(true)} />
        </Wrap>
        {otherLength && (
          <Stepper
            title={formatSpan(minutes * 60_000)}
            of="the time"
            value={minutes}
            min={5}
            max={480}
            step={5}
            onChange={(n) => change({ minutes: n })}
          />
        )}
        <Text className="text-sub text-muted">
          We’ll check back {formatSpan(minutes * 60_000)} after you start.
        </Text>
      </Section>

      <Section label="How should we remind you?">
        <Choices label="How should we remind you?" options={ringOptions} value={ring} onChange={(r) => change({ ring: r })} wide compact />
      </Section>

      {id !== undefined && (
        <View className="gap-2.5 pt-3">
          {canSkip && (
            <Button
              label="Skip it this time"
              onPress={() => {
                finishChore(db, id, waiting.day, 'skipped', Date.now());
                goBack();
              }}
            />
          )}
          <DeleteButton
            label="Delete this chore"
            onDelete={() => {
              deleteChore(db, id);
              goBack();
            }}
          />
        </View>
      )}

      <DateSheet
        key={`day:${opened}`}
        open={sheet === 'day'}
        title="First day"
        value={startsOn}
        min={saved ? undefined : today}
        onClose={() => setSheet(null)}
        onSave={(day) => {
          change({ startsOn: day });
          setSheet(null);
        }}
      />
      <TimeSheet
        key={`time:${opened}`}
        open={sheet === 'time'}
        name="Knock"
        value={minuteOfDay}
        onClose={() => setSheet(null)}
        onSave={(time) => {
          change({ minuteOfDay: time });
          setSheet(null);
        }}
      />
    </FormScreen>
  );
}

type StepperProps = {
  title: string;
  /** For screen readers, such as "the time". */
  of: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
};

function Stepper({ title, of, value, min, max, step, onChange }: StepperProps) {
  return (
    <Tile className="flex-row items-center gap-3 px-3.5 py-2.5">
      <Lines title={title} />
      <Button label="−" accessibilityLabel={`Make ${of} shorter`} size="small" disabled={value <= min} onPress={() => onChange(Math.max(min, value - step))} />
      <Button label="+" accessibilityLabel={`Make ${of} longer`} size="small" disabled={value >= max} onPress={() => onChange(Math.min(max, value + step))} />
    </Tile>
  );
}
