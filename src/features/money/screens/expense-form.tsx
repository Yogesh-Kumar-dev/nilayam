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
import { TakeFrom } from '../components/take-from';
import type { MoneyKind } from '../constants';
import { closeEnvelope, getEnvelope } from '../envelopes';
import { guessKind, kindFor } from '../kinds';
import { deleteExpense, getExpense, getSummary, saveExpense } from '../money';

type Props = {
  id?: number;
  /** The envelope this pays for in one go, which is over once it is saved. */
  paid?: number;
};

export function ExpenseForm({ id, paid }: Props) {
  const db = useDb();
  const today = useToday();
  const [saved] = useState(() => (id === undefined ? undefined : getExpense(db, id)));
  const [bill] = useState(() => (paid === undefined ? undefined : getEnvelope(db, paid)));
  const [summary] = useState(() => getSummary(db, today));
  const [things] = useState(() => getThings(db));
  const [amount, setAmount] = useState(saved ? toRupeeText(saved.amount) : bill ? toRupeeText(bill.amount) : '');
  const [kind, setKind] = useState<MoneyKind>(
    saved?.kind ?? (bill ? (guessKind(bill.name) ?? 'other') : 'groceries'),
  );
  /** Once chosen, the name no longer changes it. */
  const [chosen, setChosen] = useState(saved !== undefined);
  const [name, setName] = useState(saved?.name ?? bill?.name ?? '');
  const [day, setDay] = useState(saved?.day ?? today);
  const [thingId, setThing] = useState<number | null>(null);
  const [envelopeId, setEnvelope] = useState(saved?.envelopeId ?? bill?.id ?? null);
  const [open, setOpen] = useState(false);
  if (id !== undefined && !saved) return <Redirect href="/money" />;

  const paise = parseRupees(amount);
  // As it was before this expense, so changing one doesn't count it twice.
  const here = saved !== undefined && saved.day >= summary.month.start;
  const envelopes = summary.envelopes.map((e) => {
    if (!here || e.id !== saved.envelopeId || e.closed) return e;
    return { ...e, left: Math.max(0, e.amount - (e.used - saved.amount)) };
  });
  const aside = envelopes.reduce((sum, e) => sum + e.left, 0);
  const left = summary.left + (here ? saved.amount : 0) - (aside - summary.aside);
  // An envelope belongs to its month, so an older day can't take from it.
  const thisMonth = day >= summary.month.start;
  const from = thisMonth ? envelopes.find((e) => e.id === envelopeId) : undefined;
  const after = left - Math.max(0, (paise ?? 0) - (from?.left ?? 0));
  return (
    <FormScreen
      room="money"
      title={id === undefined ? 'Add an expense' : 'Change expense'}
      saveLabel="Save expense"
      missing={paise === null ? 'Type how much it was.' : null}
      onSave={() => {
        if (paise === null) return;
        // One from a month that is over stays as it was.
        const old = !thisMonth && saved?.day === day ? saved.envelopeId : null;
        saveExpense(
          db,
          { kind, name, amount: paise, day, envelopeId: from?.id ?? old },
          thingId,
          id,
        );
        if (bill && from?.id === bill.id) closeEnvelope(db, bill.id, true);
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
      {thisMonth && (
        <TakeFrom
          envelopes={envelopes.filter((e) => !e.closed || e.id === envelopeId)}
          everyday={summary.budget === null ? null : left}
          amount={paise}
          value={envelopeId}
          onChange={setEnvelope}
        />
      )}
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
      {summary.budget !== null && paise !== null && thisMonth && (
        <Text
          accessibilityLiveRegion="polite"
          className={`px-1 text-sub ${after < 0 ? 'font-semibold text-alert' : 'text-muted'}`}
        >
          {after < 0
            ? `This takes you ${formatRupees(-after)} over the budget.`
            : `With this, ${formatRupees(after)} is left for ${summary.envelopes.length > 0 ? 'everyday' : 'the month'}.`}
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
