import { router } from 'expo-router';
import { View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { addDays, formatDay } from '@/shared/lib/dates';
import { formatRupees } from '@/shared/lib/money';
import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/empty';
import { Choices } from '@/shared/ui/form';
import { Text } from '@/shared/ui/text';
import { GroupTitle, Lines, LinkRow, Tile } from '@/shared/ui/tile';

import { Jar } from '../components/jar';
import { KindDoors } from '../components/kind-doors';
import { MonthDays } from '../components/month-days';
import { Payment } from '../components/payment';
import type { MoneyKind } from '../constants';
import { kinds } from '../kinds';
import { getGrowth, getSummary, type Summary } from '../money';
import { changeMoneySettings, getMoneySettings, type BudgetView } from '../months';

const VIEWS: readonly { value: BudgetView; label: string }[] = [
  { value: 'jar', label: 'Jar' },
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
  const { summary, growth, view } = useQuery((d) => {
    const found = getSummary(d, today);
    return {
      summary: found,
      view: getMoneySettings(d).view,
      // Only worth asking when there is something to explain.
      growth: found.budget !== null && found.left < 0 ? getGrowth(d, today) : null,
    };
  });
  const { budget, left, kinds: spent, unknown, coming, fixed, everyday } = summary;

  if (budget === null && spent.length === 0 && unknown.length + coming.length === 0) {
    return (
      <>
        <Empty
          title="Plan the month"
          text="Set what you want to spend, then watch it go down. You can also just write down expenses."
          action={{
            label: 'Set a budget',
            onPress: () => router.push('/budget'),
          }}
        />
        <View className="px-6">
          <Button label="Add an expense" onPress={addExpense} />
        </View>
      </>
    );
  }

  const doors = budget === null ? spent : everyday.kinds;
  return (
    <>
      {budget !== null && (
        <Choices
          label="Show the budget as"
          options={VIEWS}
          value={view}
          onChange={(next) => changeMoneySettings(db, { view: next })}
          wide
        />
      )}
      <Hero summary={summary} view={view} today={today} />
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
      <Button label="Add an expense" main onPress={addExpense} />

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
          <GroupTitle label={budget === null ? 'Where it went' : 'Everyday spending'} />
          <KindDoors items={doors} onPress={(kind) => onKind(kind, budget !== null)} />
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
      {budget !== null && (
        <LinkRow label="Change the budget" onPress={() => router.push('/budget')} />
      )}
    </>
  );
}

type HeroProps = { summary: Summary; view: BudgetView; today: string };

function Hero({ summary, view, today }: HeroProps) {
  const { month, budget, carried, spent, left, daysLeft, perDay, everyday } = summary;
  if (budget === null) {
    return (
      <Tile className="gap-3 rounded-3xl p-4">
        <View>
          <Text className="font-display text-[30px] leading-9 text-foreground">
            {formatRupees(spent)} spent
          </Text>
          <Text className="text-body text-muted">Since {formatDay(month.start)}</Text>
        </View>
        <Button label="Set a budget" onPress={() => router.push('/budget')} />
      </Tile>
    );
  }
  const over = left < 0;
  const note =
    everyday.budget <= 0
      ? 'Your fixed costs are more than the budget'
      : everyday.ranOut
        ? // The jar has the day beside it.
          view === 'jar'
          ? null
          : `It ran out on ${formatDay(everyday.ranOut)}`
        : everyday.lastsUntil === null
          ? null
          : everyday.lastsUntil === month.end
            ? 'At this pace it lasts the month'
            : `At this pace it lasts until ${formatDay(everyday.lastsUntil)}`;
  return (
    <Tile className="gap-3 rounded-3xl p-4">
      <View>
        <Text
          accessibilityLiveRegion="polite"
          className={`font-display text-[30px] leading-9 ${over ? 'text-alert' : 'text-foreground'}`}
        >
          {formatRupees(Math.abs(left))} {over ? 'over' : 'left'}
        </Text>
        <Text className="text-body text-muted">
          {daysLeft === 1
            ? 'Today is the last day'
            : over
              ? `${daysLeft} days to go, until ${formatDay(month.end)}`
              : `About ${formatRupees(Math.floor(perDay / 1000) * 1000)} a day until ${formatDay(month.end)}`}
        </Text>
      </View>
      {view === 'jar' ? (
        <Jar summary={summary} />
      ) : (
        <MonthDays summary={summary} today={today} />
      )}
      {note && <Text className="font-semibold text-body text-foreground">{note}</Text>}
      {carried > 0 && (
        <Text className="text-sub text-muted">
          With {formatRupees(carried)} left over from before
        </Text>
      )}
    </Tile>
  );
}
