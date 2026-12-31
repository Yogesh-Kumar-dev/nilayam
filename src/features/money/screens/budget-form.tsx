import { useState } from 'react';

import { useDb } from '@/shared/db/provider';
import { dayOfMonth, formatDay, formatMonth } from '@/shared/lib/dates';
import { parseRupees, toRupeeText } from '@/shared/lib/money';
import { useToday } from '@/shared/lib/use-today';
import { Chip } from '@/shared/ui/chip';
import { Choices, FormScreen, Section, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Stepper } from '@/shared/ui/stepper';
import { Text } from '@/shared/ui/text';

import { AmountField } from '../components/amount-field';
import { LAST_START } from '../constants';
import { getSetBudget, setBudget } from '../money';
import { changeMoneySettings, getMoneySettings, monthOf } from '../months';

const LEFTOVER = [
  { value: 'fresh', label: 'Start fresh' },
  { value: 'carry', label: 'Add it on' },
] as const;

/** `onlyThis` raises it for this month and leaves the next ones alone. */
export function BudgetForm({ onlyThis }: { onlyThis: boolean }) {
  const db = useDb();
  const today = useToday();
  const [settings] = useState(() => getMoneySettings(db));
  const [startDay, setStart] = useState(settings.startDay);
  const [carry, setCarry] = useState(settings.carry);
  const [other, setOther] = useState(settings.startDay !== 1);
  const month = monthOf(today, startDay);
  const [amount, setAmount] = useState(() => {
    const now = getSetBudget(db, month);
    return now === null ? '' : toRupeeText(now);
  });
  const paise = parseRupees(amount);

  return (
    <FormScreen
      room="money"
      title={onlyThis ? 'Only this month' : 'Your budget'}
      saveLabel="Save budget"
      missing={paise === null ? 'Type how much you want to spend.' : null}
      onSave={() => {
        if (paise === null) return;
        if (!onlyThis) changeMoneySettings(db, { startDay, carry });
        setBudget(db, month, paise, onlyThis);
        goBack();
      }}
    >
      <AmountField
        label={onlyThis ? `Until ${formatDay(month.end)}` : 'For a month'}
        value={amount}
        onChange={setAmount}
        autoFocus={amount === ''}
      />
      {!onlyThis && (
        <>
          <Section
            label="When does your month start?"
            hint={
              startDay === 1
                ? undefined
                : `This one runs from ${formatDay(month.start)} to ${formatDay(month.end)}.`
            }
          >
            <Wrap>
              <Chip
                label="On the 1st"
                on={!other}
                role="radio"
                onPress={() => {
                  setOther(false);
                  setStart(1);
                }}
              />
              <Chip
                label="Another day, such as pay day"
                on={other}
                role="radio"
                onPress={() => {
                  setOther(true);
                  if (startDay === 1)
                    setStart(Math.min(LAST_START, Math.max(2, dayOfMonth(today))));
                }}
              />
            </Wrap>
            {other && (
              <Stepper
                title={`Day ${startDay} of each month`}
                less="One day earlier"
                more="One day later"
                value={startDay}
                min={2}
                max={LAST_START}
                onChange={setStart}
              />
            )}
          </Section>
          <Section label="If something is left over">
            <Choices
              label="If something is left over"
              options={LEFTOVER}
              value={carry ? 'carry' : 'fresh'}
              onChange={(v) => setCarry(v === 'carry')}
              wide
            />
          </Section>
          <Text className="px-1 text-sub text-muted">
            Rent, EMIs and savings can stay out. Count only what you want to keep an eye on. It
            counts from {startDay === 1 ? formatMonth(month.start) : formatDay(month.start)}.
          </Text>
        </>
      )}
    </FormScreen>
  );
}
