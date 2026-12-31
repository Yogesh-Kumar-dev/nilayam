import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { EVERY_DAY, formatTime } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { askToNotify } from '@/shared/notifications/device';
import { PagePicker } from '@/shared/papers/page-picker';
import { Chip } from '@/shared/ui/chip';
import {
  Choices,
  DeleteButton,
  Field,
  FormScreen,
  Section,
  ValueRow,
  Wrap,
} from '@/shared/ui/form';
import type { IconName } from '@/shared/ui/icon';
import { goBack } from '@/shared/ui/screen-header';
import { TimeSheet } from '@/shared/ui/time-sheet';
import { Way as WayButton } from '@/shared/ui/way';
import { WeekdayPicker } from '@/shared/ui/weekday-picker';

import {
  MOST_READING_PAGES,
  MOST_TIMES,
  partLabels,
  PARTS,
  USUAL_TIMES,
  usualMinutes,
  type Part,
  type Remind,
  type Way,
} from '../constants';
import {
  deleteReading,
  getReading,
  getReadingPages,
  saveReading,
  type FormPage,
} from '../readings';

const ways: { value: Way; label: string; icon: IconName }[] = [
  { value: 'words', label: 'Type or paste', icon: 'pen' },
  { value: 'pages', label: 'From a book', icon: 'camera' },
  { value: 'heart', label: 'By heart', icon: 'heart' },
];
const parts = PARTS.map((value) => ({ value, label: partLabels[value] }));
const reminds: { value: Remind; label: string }[] = [
  { value: 'no', label: 'No' },
  { value: 'notify', label: 'A notification' },
  { value: 'knock', label: 'Knock' },
];
const DAYS = [
  { value: 'every', label: 'Every day' },
  { value: 'some', label: 'Some days' },
] as const;
const LONGEST = 40_000;

export function ReadingForm({ id }: { id?: number }) {
  const db = useDb();
  const today = useToday();
  const [saved] = useState(() => (id === undefined ? undefined : getReading(db, id, today)));
  const [way, setWay] = useState<Way>(saved?.way ?? 'words');
  const [name, setName] = useState(saved?.name ?? '');
  const [words, setWords] = useState(saved?.words ?? '');
  const [otherWords, setOther] = useState(saved?.otherWords ?? '');
  const [pages, setPages] = useState<FormPage[]>(() =>
    id === undefined ? [] : getReadingPages(db, id),
  );
  const [busy, setBusy] = useState(false);
  const usual = USUAL_TIMES.some((n) => n === (saved?.times ?? 1));
  const [times, setTimes] = useState(String(saved?.times ?? 1));
  const [typing, setTyping] = useState(!usual);
  const [part, setPart] = useState<Part>(saved?.part ?? 'morning');
  const [daysMask, setMask] = useState(saved?.daysMask ?? EVERY_DAY);
  const [some, setSome] = useState(daysMask !== EVERY_DAY);
  const [remind, setRemind] = useState<Remind>(saved?.remind ?? 'no');
  const [picked, setPicked] = useState(saved?.minuteOfDay ?? null);
  const [timing, setTiming] = useState(false);
  if (id !== undefined && !saved) {
    return <Redirect href={{ pathname: '/household', params: { tab: 'devotion' } }} />;
  }

  // The usual time follows the part of the day until someone picks one.
  const minuteOfDay = picked ?? usualMinutes[part];
  const count = Number(times);
  const missing = busy
    ? 'Reading it…'
    : !name.trim()
      ? 'Say what it’s called.'
      : way === 'words' && !words.trim()
        ? 'Type or paste the words.'
        : way === 'pages' && pages.length === 0
          ? 'Add a page of the book.'
          : !(count >= 1 && count <= MOST_TIMES)
            ? `Choose from 1 to ${MOST_TIMES} times.`
            : null;
  const save = async () => {
    if (remind !== 'no') await askToNotify();
    saveReading(
      db,
      {
        name,
        way,
        words,
        otherWords,
        times: count,
        part,
        daysMask: some ? daysMask : EVERY_DAY,
        remind,
        minuteOfDay,
      },
      pages,
      id,
    );
    goBack();
  };

  return (
    <FormScreen
      room="devotion"
      title={id === undefined ? 'Add a reading' : 'Change reading'}
      saveLabel="Save reading"
      missing={missing}
      onSave={save}
    >
      <Section label="How do you read it?">
        <View accessibilityRole="radiogroup" className="flex-row gap-2">
          {ways.map((w) => (
            <WayButton
              key={w.value}
              icon={w.icon}
              label={w.label}
              on={w.value === way}
              onPress={() => {
                Keyboard.dismiss();
                setWay(w.value);
              }}
            />
          ))}
        </View>
      </Section>
      <Field
        label="What is it called?"
        value={name}
        onChange={setName}
        placeholder="Such as morning prayer"
      />
      {way === 'words' && (
        <>
          <Field
            label="The words, in any language"
            value={words}
            onChange={setWords}
            placeholder="Type or paste them here"
            multiline
            tall
            exact
            maxLength={LONGEST}
          />
          <Field
            label="The same in other letters, if you want"
            value={otherWords}
            onChange={setOther}
            placeholder="Such as Telugu in English letters"
            multiline
            exact
            maxLength={LONGEST}
          />
        </>
      )}
      {way === 'pages' && (
        <PagePicker
          pages={pages}
          onChange={setPages}
          onBusy={setBusy}
          most={MOST_READING_PAGES}
          full={`A reading can have ${MOST_READING_PAGES} pages. Add another one for the rest.`}
        />
      )}
      <Section label="How many times?">
        <Wrap>
          {USUAL_TIMES.map((n) => (
            <Chip
              key={n}
              label={n === 1 ? 'Once' : String(n)}
              on={!typing && count === n}
              role="radio"
              onPress={() => {
                setTyping(false);
                setTimes(String(n));
              }}
            />
          ))}
          <Chip label="Another number" on={typing} role="radio" onPress={() => setTyping(true)} />
        </Wrap>
        {typing && (
          <Field
            label="How many?"
            value={times}
            onChange={(text) => setTimes(text.replace(/\D/g, '').slice(0, 4))}
            placeholder="Such as 51"
            number
          />
        )}
      </Section>
      <Section label="When?">
        <Choices label="When?" options={parts} value={part} onChange={setPart} />
        <Choices
          label="On which days?"
          options={DAYS}
          value={some ? 'some' : 'every'}
          onChange={(v) => setSome(v === 'some')}
        />
        {some && <WeekdayPicker label="Read" value={daysMask} onChange={setMask} />}
      </Section>
      <Section
        label="Remind me?"
        hint={remind === 'no' ? undefined : 'It never says what the reading is.'}
      >
        <Choices label="Remind me?" options={reminds} value={remind} onChange={setRemind} />
      </Section>
      {remind !== 'no' && (
        <ValueRow
          label="At"
          value={formatTime(minuteOfDay)}
          onPress={() => {
            Keyboard.dismiss();
            setTiming(true);
          }}
        />
      )}
      {id !== undefined && (
        <View className="pt-3">
          <DeleteButton
            label="Delete this reading"
            onDelete={() => {
              // Past the reading itself, which is gone.
              router.dismissTo({ pathname: '/household', params: { tab: 'devotion' } });
              deleteReading(db, id);
            }}
          />
        </View>
      )}
      <TimeSheet
        key={String(timing)}
        open={timing}
        name="Remind me"
        value={minuteOfDay}
        onClose={() => setTiming(false)}
        onSave={(minute) => {
          setPicked(minute);
          setTiming(false);
        }}
      />
    </FormScreen>
  );
}
