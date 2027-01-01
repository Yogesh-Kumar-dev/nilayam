import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { EVERY_DAY, formatDayFrom } from '@/shared/lib/dates';
import { parseRupees, toRupeeText } from '@/shared/lib/money';
import { useToday } from '@/shared/lib/use-today';
import { askToNotify } from '@/shared/notifications/device';
import { Chip } from '@/shared/ui/chip';
import { DateSheet } from '@/shared/ui/date-sheet';
import {
  Choices,
  DeleteButton,
  Field,
  FormScreen,
  Section,
  ValueRow,
  Wrap,
} from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Stepper } from '@/shared/ui/stepper';
import { Text } from '@/shared/ui/text';
import { WeekdayPicker } from '@/shared/ui/weekday-picker';

import { AmountField } from '../components/amount-field';
import { KindPicker } from '../components/kind-picker';
import type { MoneyKind } from '../constants';
import { guessKind } from '../kinds';
import {
  couldChangePast,
  deleteRegular,
  describeRegular,
  getRegular,
  priceOn,
  saveRegular,
} from '../regulars';

type How = 'daily' | 'some' | 'week' | 'month' | 'other';
const HOW: { value: How; label: string }[] = [
  { value: 'daily', label: 'Every day' },
  { value: 'some', label: 'Some days' },
  { value: 'week', label: 'Every week' },
  { value: 'month', label: 'Every month' },
  { value: 'other', label: 'Something else' },
];
const SAME = [
  { value: 'yes', label: 'Yes, add it' },
  { value: 'no', label: 'No, ask me' },
] as const;
const PAST = [
  { value: 'today', label: 'From today' },
  { value: 'past', label: 'The past too' },
] as const;
const MOST = 24;

export function RegularForm({ id }: { id?: number }) {
  const db = useDb();
  const today = useToday();
  const [saved] = useState(() => (id === undefined ? undefined : getRegular(db, id)));
  const [name, setName] = useState(saved?.name ?? '');
  const [amount, setAmount] = useState(saved ? toRupeeText(priceOn(saved, today)) : '');
  const [kind, setKind] = useState<MoneyKind>(saved?.kind ?? 'bills');
  const [chosen, setChosen] = useState(saved !== undefined);
  const [startsOn, setStartsOn] = useState(saved?.startsOn ?? today);
  const [every, setEvery] = useState(saved?.every ?? 1);
  const [daysMask, setMask] = useState(saved?.daysMask ?? EVERY_DAY);
  const [fixed, setFixed] = useState(saved?.fixed ?? true);
  const [how, setHow] = useState<How>(() => {
    if (!saved) return 'month';
    if (saved.every > 1) return 'other';
    if (saved.unit === 'day') return saved.daysMask === EVERY_DAY ? 'daily' : 'some';
    return saved.unit;
  });
  const [otherUnit, setOtherUnit] = useState<'day' | 'week' | 'month'>(saved?.unit ?? 'month');
  const [when, setWhen] = useState<'today' | 'past' | null>(null);
  const [open, setOpen] = useState(false);
  if (id !== undefined && !saved) return <Redirect href="/money" />;

  const unit = how === 'other' ? otherUnit : how === 'daily' || how === 'some' ? 'day' : how;
  const times = how === 'other' ? Math.max(2, every) : 1;
  const mask = how === 'some' ? daysMask : EVERY_DAY;
  const paise = parseRupees(amount);
  const asks =
    saved !== undefined &&
    paise !== null &&
    mask !== 0 &&
    couldChangePast(saved, { amount: paise, startsOn, unit, every: times, daysMask: mask }, today);
  const save = async () => {
    if (paise === null) return;
    if (!fixed) await askToNotify();
    const regularId = saveRegular(
      db,
      {
        name,
        kind,
        startsOn,
        unit,
        every: times,
        daysMask: mask,
        fixed,
        amount: paise,
      },
      today,
      id,
      asks && when === 'past',
    );
    if (id === undefined)
      router.replace({
        pathname: '/regular',
        params: { id: String(regularId) },
      });
    else goBack();
  };

  return (
    <FormScreen
      room="money"
      title={id === undefined ? 'Add a regular' : 'Change regular'}
      saveLabel="Save regular"
      missing={
        !name.trim()
          ? 'Say what it is.'
          : paise === null
            ? 'Type how much it is.'
            : mask === 0
              ? 'Choose at least one day.'
              : asks && when === null
                ? 'Say from when this counts.'
                : null
      }
      onSave={save}
    >
      <Field
        label="What is it?"
        value={name}
        onChange={(text) => {
          setName(text);
          if (!chosen) setKind(guessKind(text) ?? kind);
        }}
        placeholder="Such as milk or wifi"
      />
      <AmountField
        label={fixed ? 'Each time' : 'About how much?'}
        value={amount}
        onChange={setAmount}
      />
      <Section label="How often?">
        <Wrap>
          {HOW.map(({ value, label }) => (
            <Chip
              key={value}
              label={label}
              on={how === value}
              role="radio"
              onPress={() => setHow(value)}
            />
          ))}
        </Wrap>
        {how === 'some' && (
          <WeekdayPicker label="Which days?" value={daysMask} onChange={setMask} />
        )}
        {how === 'other' && (
          <>
            <Choices
              label="Count in"
              options={[
                { value: 'day', label: 'Days' },
                { value: 'week', label: 'Weeks' },
                { value: 'month', label: 'Months' },
              ]}
              value={otherUnit}
              onChange={setOtherUnit}
              wide
            />
            <Stepper
              title={describeRegular({ unit, every: times, daysMask: mask })}
              less="Make the gap shorter"
              more="Make the gap longer"
              value={times}
              min={2}
              max={MOST}
              onChange={setEvery}
            />
          </>
        )}
      </Section>
      <ValueRow
        label={unit === 'day' && times === 1 ? 'From' : 'First one on'}
        value={startsOn === today ? 'Today' : formatDayFrom(startsOn, today)}
        onPress={() => {
          Keyboard.dismiss();
          setOpen(true);
        }}
      />
      <Section
        label="Is it always the same amount?"
        hint={
          fixed
            ? 'It’s counted by itself on each of its days.'
            : 'We’ll ask how much it was on the day. Until then, this amount is kept aside.'
        }
      >
        <Choices
          label="Is it always the same amount?"
          options={SAME}
          value={fixed ? 'yes' : 'no'}
          onChange={(v) => setFixed(v === 'yes')}
          wide
        />
      </Section>
      <Section label="What is it for?">
        <KindPicker
          value={kind}
          onChange={(next) => {
            setKind(next);
            setChosen(true);
          }}
        />
      </Section>
      {asks && (
        <Section
          label="From when does this count?"
          hint={
            when === 'past'
              ? 'Every day so far is changed too, except skipped days and ones with their own amount.'
              : 'From today keeps the past as it was. To put a mistake right, change the past too.'
          }
        >
          <Choices
            label="From when does this count?"
            options={PAST}
            value={when}
            onChange={setWhen}
            wide
          />
        </Section>
      )}
      {id !== undefined && (
        <View className="gap-2.5 pt-3">
          <Text className="px-1 text-sub text-muted">
            Deleting also takes away what it has already cost. To keep that, stop it instead.
          </Text>
          <DeleteButton
            label="Delete with its past"
            onDelete={() => {
              deleteRegular(db, id);
              router.dismissTo('/money');
            }}
          />
        </View>
      )}
      <DateSheet
        key={String(open)}
        open={open}
        title="When does it start?"
        value={startsOn}
        onClose={() => setOpen(false)}
        onSave={(day) => {
          setStartsOn(day);
          setOpen(false);
        }}
      />
    </FormScreen>
  );
}
