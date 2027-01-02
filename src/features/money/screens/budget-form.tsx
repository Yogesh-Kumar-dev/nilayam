import { useState } from 'react';

import { useDb } from '@/shared/db/provider';
import { dayOfMonth, formatDay, formatMonth, formatTime } from '@/shared/lib/dates';
import { formatRupees, parseRupees, toRupeeText } from '@/shared/lib/money';
import { useToday } from '@/shared/lib/use-today';
import { syncReminders } from '@/features/reminders/sync';
import { askToNotify } from '@/shared/notifications/device';
import { Chip } from '@/shared/ui/chip';
import { Choices, FormScreen, Section, ValueRow, Wrap } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Stepper } from '@/shared/ui/stepper';
import { Text } from '@/shared/ui/text';
import { TimeSheet } from '@/shared/ui/time-sheet';
import { ToggleRow } from '@/shared/ui/toggle';

import { AmountField } from '../components/amount-field';
import { doubtOf, nameOf } from '../components/closing-tile';
import { LAST_START } from '../constants';
import { getClosing, getSetBudget, setBudget, setMonthBudget } from '../money';
import { answerLeftover, changeMoneySettings, getMoneySettings, monthOf } from '../months';

const LEFTOVER = [
  { value: 'ask', label: 'Ask me' },
  { value: 'fresh', label: 'Start fresh' },
  { value: 'carry', label: 'Add it on' },
] as const;
const ANSWERS = [
  { value: 'fresh', label: 'Start fresh' },
  { value: 'carry', label: 'Add it on' },
] as const;

/** `onlyThis` raises it for this month and leaves the next ones alone. */
export function BudgetForm({ onlyThis }: { onlyThis: boolean }) {
  const db = useDb();
  const today = useToday();
  const [settings] = useState(() => getMoneySettings(db));
  const [startDay, setStart] = useState(settings.startDay);
  const [leftover, setLeftover] = useState(settings.leftover);
  const [closing] = useState(() => getClosing(db, today));
  const [answer, setAnswer] = useState(closing?.choice ?? 'ask');
  const [remind, setRemind] = useState(settings.remind);
  const [remindAt, setRemindAt] = useState(settings.remindAt);
  const [sheet, setSheet] = useState(false);
  const [opened, setOpened] = useState(0);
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
      onSave={async () => {
        if (paise === null) return;
        if (!onlyThis) {
          changeMoneySettings(db, { startDay, leftover, remind, remindAt });
          if (closing && answer !== 'ask' && answer !== closing.choice) {
            answerLeftover(db, closing.month, answer);
          }
        }
        if (onlyThis) setBudget(db, month, paise, true);
        else setMonthBudget(db, month, paise);
        if (!onlyThis && remind) {
          await askToNotify();
          await syncReminders(db).catch(() => {});
        }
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
              value={leftover}
              onChange={setLeftover}
              compact
            />
          </Section>
          {closing && (
            <Section
              label={`${formatRupees(closing.left)} left from ${nameOf(closing.month)}`}
              hint={doubtOf(closing) ?? undefined}
            >
              <Choices
                label={`What was left from ${nameOf(closing.month)}`}
                options={ANSWERS}
                value={answer === 'ask' ? null : answer}
                onChange={setAnswer}
                wide
              />
            </Section>
          )}
          <ToggleRow
            label="Remind me to write down expenses"
            detail={remind ? 'A notification every day' : 'Off'}
            value={remind}
            onChange={setRemind}
          />
          {remind && (
            <ValueRow
              label="At"
              value={formatTime(remindAt)}
              onPress={() => {
                setOpened((n) => n + 1);
                setSheet(true);
              }}
            />
          )}
          <TimeSheet
            key={opened}
            open={sheet}
            name="Reminder"
            value={remindAt}
            onClose={() => setSheet(false)}
            onSave={(time) => {
              setRemindAt(time);
              setSheet(false);
            }}
          />
          <Text className="px-1 text-sub text-muted">
            Count everything you spend in a month, with rent, EMIs and bills. It counts from{' '}
            {startDay === 1 ? formatMonth(month.start) : formatDay(month.start)}.
          </Text>
        </>
      )}
    </FormScreen>
  );
}
