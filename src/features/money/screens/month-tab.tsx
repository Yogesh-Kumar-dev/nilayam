import { router } from 'expo-router';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { useQuery } from '@/shared/db/use-query';
import { addDays, formatDay } from '@/shared/lib/dates';
import { formatRupees } from '@/shared/lib/money';
import { colors } from '@/shared/theme/colors';
import { useRoom } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/empty';
import { IconDoor } from '@/shared/ui/icon-door';
import { Text } from '@/shared/ui/text';
import { GroupTitle, Lines, LinkRow, Tile } from '@/shared/ui/tile';
import { Windows } from '@/shared/ui/windows';

import { Payment } from '../components/payment';
import type { MoneyKind } from '../constants';
import { kinds } from '../kinds';
import { getGrowth, getSummary, type Summary } from '../money';

const PANES = 20;
const GAP = 7;
/** What is around the windows: the page's edges and the tile's. */
const EDGES = 64;
const MAX_WIDTH = 480;
const FEW = 3;
const addExpense = () => router.push('/expense');

type Props = { today: string; onKind: (kind: MoneyKind) => void };

export function MonthTab({ today, onKind }: Props) {
  const { summary, growth } = useQuery((d) => {
    const found = getSummary(d, today);
    return {
      summary: found,
      // Only worth asking when there is something to explain.
      growth: found.budget !== null && found.left < 0 ? getGrowth(d, today) : null,
    };
  });
  const { budget, left, kinds: spent, unknown, coming } = summary;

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

  const most = spent[0]?.amount ?? 1;
  return (
    <>
      <Hero summary={summary} />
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
            <Tile onPress={() => onKind(growth.kind)}>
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

      {spent.length > 0 && <GroupTitle label="Where it went" />}
      {spent.map(({ kind, amount }) => (
        <KindBar
          key={kind}
          kind={kind}
          amount={amount}
          share={amount / most}
          onPress={() => onKind(kind)}
        />
      ))}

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

function Hero({ summary }: { summary: Summary }) {
  const { month, budget, carried, spent, kept, left, daysLeft, perDay } = summary;
  const room = Math.min(useWindowDimensions().width, MAX_WIDTH) - EDGES;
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
  const whole = budget + carried;
  // The last light stays on until it is really gone.
  const lit = left <= 0 ? 0 : Math.max(1, Math.round((left / whole) * PANES));
  const over = left < 0;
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
      <View aria-hidden className="gap-1.5">
        {[0, PANES / 2].map((from) => (
          <Windows
            key={from}
            count={PANES / 2}
            lit={Math.max(0, lit - from)}
            width={(room - GAP * (PANES / 2 - 1)) / (PANES / 2)}
            height={32}
            gap={GAP}
          />
        ))}
      </View>
      <View>
        <Sum label="Budget" amount={formatRupees(budget)} />
        {carried > 0 && <Sum label="Left over from before" amount={`+ ${formatRupees(carried)}`} />}
        <Sum label="Spent so far" amount={`− ${formatRupees(spent)}`} />
        {kept > 0 && <Sum label="Kept for regulars" amount={`− ${formatRupees(kept)}`} />}
      </View>
    </Tile>
  );
}

const Sum = ({ label, amount }: { label: string; amount: string }) => (
  <View className="flex-row justify-between">
    <Text className="text-body text-foreground">{label}</Text>
    <Text className="text-body text-foreground">{amount}</Text>
  </View>
);

type BarProps = {
  kind: MoneyKind;
  amount: number;
  share: number;
  onPress: () => void;
};

function KindBar({ kind, amount, share, onPress }: BarProps) {
  const { accent, tint } = useRoom();
  const { label, icon, color } = kinds[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${formatRupees(amount)}`}
      accessibilityHint="Lists what it was"
      onPress={onPress}
      className="min-h-12 flex-row items-center gap-3 active:opacity-60"
    >
      <IconDoor icon={icon} color={color} size={38} />
      <View className="flex-1 gap-1">
        <View className="flex-row justify-between">
          <Text className="font-semibold text-body text-foreground">{label}</Text>
          <Text className="text-body text-foreground">{formatRupees(amount)}</Text>
        </View>
        <View className="h-[9px] overflow-hidden rounded-full" style={{ backgroundColor: tint }}>
          <View
            className="h-full rounded-full"
            style={{
              width: `${Math.max(3, share * 100)}%`,
              backgroundColor: accent,
              borderColor: colors.foreground,
            }}
          />
        </View>
      </View>
    </Pressable>
  );
}
