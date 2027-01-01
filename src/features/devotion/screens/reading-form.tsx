import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { formatTime } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { askToNotify } from '@/shared/notifications/device';
import { PagePicker } from '@/shared/papers/page-picker';
import {
  Choices,
  DeleteButton,
  Field,
  FormScreen,
  Section,
  ValueRow,
} from '@/shared/ui/form';
import type { IconName } from '@/shared/ui/icon';
import { goBack } from '@/shared/ui/screen-header';
import { TimeSheet } from '@/shared/ui/time-sheet';
import { Way as WayButton } from '@/shared/ui/way';

import {
  MOST_READING_PAGES,
  USUAL_MINUTE,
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
const reminds: { value: Remind; label: string }[] = [
  { value: 'no', label: 'No' },
  { value: 'notify', label: 'A notification' },
  { value: 'knock', label: 'Ring' },
];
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
  const [remind, setRemind] = useState<Remind>(saved?.remind ?? 'no');
  const [minuteOfDay, setMinute] = useState(saved?.minuteOfDay ?? USUAL_MINUTE);
  const [timing, setTiming] = useState(false);
  if (id !== undefined && !saved) {
    return <Redirect href={{ pathname: '/household', params: { tab: 'devotion' } }} />;
  }

  const missing = busy
    ? 'Reading it…'
    : !name.trim()
      ? 'Say what it’s called.'
      : way === 'words' && !words.trim()
        ? 'Type or paste the words.'
        : way === 'pages' && pages.length === 0
          ? 'Add a page of the book.'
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
      <Section
        label="Remind me?"
        hint={remind === 'no' ? undefined : 'Every day, until it’s read. It never says what the reading is.'}
      >
        <Choices label="Remind me?" options={reminds} value={remind} onChange={setRemind} />
      </Section>
      {remind !== 'no' && (
        <ValueRow
          label="Every day at"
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
          setMinute(minute);
          setTiming(false);
        }}
      />
    </FormScreen>
  );
}
