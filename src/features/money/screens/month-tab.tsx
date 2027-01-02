import { router } from 'expo-router';
import { View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { addDays, formatDay } from '@/shared/lib/dates';
import { formatRupees } from '@/shared/lib/money';
import { Button } from '@/shared/ui/button';
import { Choices } from '@/shared/ui/form';
import { Text } from '@/shared/ui/text';
import { GroupTitle, Lines, LinkRow, Tile } from '@/shared/ui/tile';

import { ClosingTile, nameOf } from '../components/closing-tile';
import { Jar } from '../components/jar';
import { KindDoors } from '../components/kind-doors';
import { MonthDays } from '../components/month-days';
import { Envelopes, openPlan, PlanTile, UnpaidTile } from '../components/month-plan';
import { Payment } from '../components/payment';
import type { MoneyKind } from '../constants';
import { asksForPlan, getUnpaid, isPlanned } from '../envelopes';
import { kinds } from '../kinds';
import { getClosing, getGrowth, getSummary, type Summary } from '../money';
import { changeMoneySettings, getMoneySettings, monthBefore, type BudgetView } from '../months';
import { shortName } from '../plan';

const VIEWS: readonly { value: BudgetView; label: string }[] = [
  { value: 'jar', label: 'What’s left' },
  { value: 'days', label: 'Day by day' },
];
const FEW = 3;
const addExpense = () => router.push('/expense');

type Props = {
  today: string;
  /** Shows what it was. `everyday` leaves regulars out, as the doors do. */
  onKind: (kind: MoneyKind, everyday: boolean) => void;
  onRegulars: () => void;
};

export function MonthTab({ today, onKind, onRegulars }: Props) {
  const db = useDb();
  const { summary, growth, view, closing, asks, before, unpaid, planned } = useQuery((d) => {
    const found = getSummary(d, today);
    const last = monthBefore(found.month, getMoneySettings(d).startDay);
    return {
      asks: found.budget !== null && asksForPlan(d, found.month, today),
      before: last,
      planned: isPlanned(d, found.month),
      unpaid: getUnpaid(d, last),
      summary: found,
      view: getMoneySettings(d).view,
      closing: getClosing(d, today),
      // Only worth asking when there is something to explain.
      growth: found.budget !== null && found.left < 0 ? getGrowth(d, today) : null,
    };
  });
  const { month, budget, left, kinds: spent, unknown, coming, fixed, everyday } = summary;

  // Day by day counts everything, so what it was for does too.
  const all = budget === null || view === 'days';
  const doors = all ? spent : everyday.kinds;
  return (
    <>
      <Choices
        label="What to show"
        options={VIEWS}
        value={view}
        onChange={(next) => changeMoneySettings(db, { view: next })}
        wide
      />
      {asks && budget !== null && <PlanTile month={month} budget={budget} />}
      {closing?.choice === 'ask' && <ClosingTile closing={closing} />}
      {unpaid.map((e) => (
        <UnpaidTile key={e.id} envelope={e} before={nameOf(before)} month={month} />
      ))}
      <Hero
        summary={summary}
        view={view}
        today={today}
        before={closing ? nameOf(closing.month) : 'before'}
      />
      {budget !== null && fixed.total > 0 && (
        <Tile onPress={onRegulars} accessibilityHint="Shows your regulars">
          <Lines
            title="Fixed this month"
            lines={[
              fixed.coming > 0
                ? `${formatRupees(fixed.paid)} paid, ${formatRupees(fixed.coming)} to come`
                : 'All paid',
            ]}
          />
          <Text className="font-semibold text-title text-foreground">
            {formatRupees(fixed.total)}
          </Text>
        </Tile>
      )}
      <Envelopes month={month} envelopes={summary.envelopes} aside={summary.aside} />
      {unknown.map(({ regular, day, amount }) => (
        <Payment
          key={`${regular.id}:${day}`}
          kind={regular.kind}
          name={`How much was ${regular.name}?`}
          line={`${formatDay(day)}, about ${formatRupees(amount)}`}
          amount={amount}
          side={
            <Button
              label="Add"
              accessibilityLabel={`Add how much ${regular.name} was`}
              size="small"
              main
              onPress={() =>
                router.push({
                  pathname: '/bill',
                  params: { regular: String(regular.id), day },
                })
              }
            />
          }
        />
      ))}
      <Button label="Add an expense" main={budget !== null && !asks} onPress={addExpense} />

      {budget !== null && left < 0 && (
        <>
          {growth && (
            <Tile onPress={() => onKind(growth.kind, false)}>
              <Lines
                title="What changed most?"
                lines={[
                  `${kinds[growth.kind].label}, ${formatRupees(growth.more)} more than by now last month`,
                ]}
              />
            </Tile>
          )}
          <Tile>
            <Lines
              title="Need more this month?"
              lines={['Raise it without changing the next one.']}
            />
            <Button
              label="Raise"
              accessibilityLabel="Raise the budget for this month only"
              size="small"
              onPress={() => router.push({ pathname: '/budget', params: { only: 'this' } })}
            />
          </Tile>
        </>
      )}

      {doors.length > 0 && (
        <>
          <GroupTitle label={all ? 'Where it went' : 'Everyday spending'} />
          <KindDoors items={doors} onPress={(kind) => onKind(kind, !all)} />
        </>
      )}

      {coming.length > 0 && <GroupTitle label="Coming up" />}
      {coming.slice(0, FEW).map(({ regular, day, amount }) => (
        <Payment
          key={`${regular.id}:${day}`}
          kind={regular.kind}
          name={regular.name}
          line={`${day === addDays(today, 1) ? 'Tomorrow' : formatDay(day)}${regular.fixed ? '' : ', about this much'}`}
          amount={amount}
          onPress={() =>
            router.push({
              pathname: '/regular',
              params: { id: String(regular.id) },
            })
          }
        />
      ))}
      {budget !== null && !asks && (
        <LinkRow
          label={
            planned
              ? shortName(month) === 'the month'
                ? 'Change the plan'
                : `Change ${shortName(month)}’s plan`
              : `Plan ${shortName(month)}`
          }
          onPress={openPlan}
        />
      )}
      <LinkRow
        label={budget === null ? 'Set only an amount' : 'Change the budget'}
        onPress={() => router.push('/budget')}
      />
    </>
  );
}

type HeroProps = {
  summary: Summary;
  view: BudgetView;
  today: string;
  /** The month that money was carried from. */
  before: string;
};

function Hero({ summary, view, today, before }: HeroProps) {
  const { month, budget, carried, spent, left, daysLeft, everyday } = summary;
  if (budget === null) {
    return (
      <Tile className="gap-3 rounded-3xl p-4">
        <View>
          <Text className="font-display text-[30px] leading-9 text-foreground">
            {spent > 0 ? `${formatRupees(spent)} spent` : 'Plan the month'}
          </Text>
          <Text className="text-body text-muted">
            {spent > 0
              ? `Since ${formatDay(month.start)}`
              : 'Set what you want to spend, then watch it go down'}
          </Text>
        </View>
        {view === 'jar' ? (
          <Jar summary={summary} />
        ) : (
          <MonthDays summary={summary} today={today} />
        )}
        <Button label={`Plan ${shortName(month)}`} main onPress={openPlan} />
      </Tile>
    );
  }
  const over = left < 0;
  const byDay = view === 'days';
  const rest = `${formatRupees(Math.abs(left))} ${over ? 'over' : 'left'}`;
  const toGo = daysLeft === 1 ? 'last day today' : `${daysLeft} days to go`;
  const note =
    everyday.budget < 0
      ? summary.envelopes.length > 0
        ? 'What’s fixed and planned is more than the budget'
        : 'Your fixed costs are more than the budget'
      : left === 0
        ? 'All spent'
      : byDay || everyday.lastsUntil === null
        ? null
        : everyday.lastsUntil === month.end
          ? 'At this pace it lasts the month'
          : `At this pace it lasts until about ${formatDay(everyday.lastsUntil)}`;
  return (
    <Tile className="gap-3 rounded-3xl p-4">
      <View>
        <Text
          accessibilityLiveRegion="polite"
          className={`font-display text-[30px] leading-9 ${over && !byDay ? 'text-alert' : 'text-foreground'}`}
        >
          {byDay ? `${formatRupees(spent)} spent` : rest}
        </Text>
        <Text className="text-body text-muted">
          {byDay
            ? `${rest}, ${toGo}`
            : daysLeft === 1
              ? 'Today is the last day'
              : `${toGo}, until ${formatDay(month.end)}`}
        </Text>
      </View>
      {byDay ? <MonthDays summary={summary} today={today} /> : <Jar summary={summary} />}
      {note && <Text className="font-semibold text-body text-foreground">{note}</Text>}
      {carried > 0 && (
        <Text className="text-sub text-muted">
          With {formatRupees(carried)} left over from {before}
        </Text>
      )}
    </Tile>
  );
}
