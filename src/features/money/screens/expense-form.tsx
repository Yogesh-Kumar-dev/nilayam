import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { getThings } from '@/features/household/things';
import { useDb } from '@/shared/db/provider';
import { formatDayFrom } from '@/shared/lib/dates';
import { formatRupees, parseRupees, toRupeeText } from '@/shared/lib/money';
import { useToday } from '@/shared/lib/use-today';
import { Chip } from '@/shared/ui/chip';
import { DateSheet } from '@/shared/ui/date-sheet';
import { DeleteButton, Field, FormScreen, Section, ValueRow, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';

import { AmountField } from '../components/amount-field';
import { KindPicker } from '../components/kind-picker';
import type { MoneyKind } from '../constants';
import { guessKind, kindFor } from '../kinds';
import { deleteExpense, getExpense, getSummary, saveExpense } from '../money';

export function ExpenseForm({ id }: { id?: number }) {
  const db = useDb();
  const today = useToday();
  const [saved] = useState(() => (id === undefined ? undefined : getExpense(db, id)));
  const [summary] = useState(() => getSummary(db, today));
  const [things] = useState(() => getThings(db));
  const [amount, setAmount] = useState(saved ? toRupeeText(saved.amount) : '');
  const [kind, setKind] = useState<MoneyKind>(saved?.kind ?? 'groceries');
  /** Once chosen, the name no longer changes it. */
  const [chosen, setChosen] = useState(saved !== undefined);
  const [name, setName] = useState(saved?.name ?? '');
  const [day, setDay] = useState(saved?.day ?? today);
  const [thingId, setThing] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  if (id !== undefined && !saved) return <Redirect href="/money" />;

  const paise = parseRupees(amount);
  const after =
    summary.left + (saved && saved.day >= summary.month.start ? saved.amount : 0) - (paise ?? 0);
  return (
    <FormScreen
      room="money"
      title={id === undefined ? 'Add an expense' : 'Change expense'}
      saveLabel="Save expense"
      missing={paise === null ? 'Type how much it was.' : null}
      onSave={() => {
        if (paise === null) return;
        saveExpense(db, { kind, name, amount: paise, day }, thingId, id);
        goBack();
      }}
    >
      <AmountField
        label="How much?"
        value={amount}
        onChange={setAmount}
        autoFocus={id === undefined}
      />
      <KindPicker
        value={kind}
        onChange={(next) => {
          setKind(next);
          setChosen(true);
        }}
      />
      <Field
        label="Name, if you want"
        value={name}
        onChange={(text) => {
          setName(text);
          if (!chosen) setKind(guessKind(text) ?? kind);
        }}
        placeholder="Such as vegetables"
      />
      <ValueRow
        label="When?"
        value={day === today ? 'Today' : formatDayFrom(day, today)}
        onPress={() => {
          Keyboard.dismiss();
          setOpen(true);
        }}
      />
      {things.length > 0 && (
        <Section
          label="For one of your things?"
          hint={thingId === null ? undefined : 'It goes into its history too.'}
        >
          <Wrap>
            {[{ id: null, name: 'No', kind: null }, ...things].map((t) => (
              <Chip
                key={t.id}
                label={t.name}
                on={t.id === thingId}
                role="radio"
                onPress={() => {
                  setThing(t.id);
                  if (t.kind && !chosen) setKind(guessKind(name) ?? kindFor(t.kind));
                }}
              />
            ))}
          </Wrap>
        </Section>
      )}
      {summary.budget !== null && paise !== null && day >= summary.month.start && (
        <Text
          accessibilityLiveRegion="polite"
          className={`px-1 text-sub ${after < 0 ? 'font-semibold text-alert' : 'text-muted'}`}
        >
          {after < 0
            ? `This takes you ${formatRupees(-after)} over the budget.`
            : `With this, ${formatRupees(after)} is left for the month.`}
        </Text>
      )}
      {id !== undefined && (
        <View className="pt-3">
          <DeleteButton
            label="Delete this expense"
            onDelete={() => {
              deleteExpense(db, id);
              goBack();
            }}
          />
        </View>
      )}
      <DateSheet
        key={String(open)}
        open={open}
        title="When was it?"
        value={day}
        max={today}
        onClose={() => setOpen(false)}
        onSave={(next) => {
          setDay(next);
          setOpen(false);
        }}
      />
    </FormScreen>
  );
}
