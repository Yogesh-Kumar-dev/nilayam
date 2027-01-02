import { router } from 'expo-router';
import { View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { formatRupees } from '@/shared/lib/money';
import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';

import { closeEnvelope, markPlanned, moveEnvelope, type Envelope } from '../envelopes';
import type { Month } from '../months';
import { shortName } from '../plan';
import { EnvelopeArt } from './envelope';

export const openPlan = () => router.push('/plan-month');

/** At the start of a month, while it can still be planned. */
export function PlanTile({ month, budget }: { month: Month; budget: number }) {
  const db = useDb();
  const name = shortName(month);
  return (
    <Tile className="gap-3.5 rounded-3xl p-4">
      <View className="flex-row items-center gap-3.5">
        <EnvelopeArt of="month" width={92} label={name === 'the month' ? 'New' : name} />
        <View className="flex-1">
          <Text className="font-display text-heading text-foreground">Plan {name}</Text>
          <Text className="text-body text-muted">See what it will need before it’s spent</Text>
        </View>
      </View>
      <Button label="Plan it" main onPress={openPlan} />
      <Button
        label={`Keep the budget, ${formatRupees(budget)}`}
        onPress={() => markPlanned(db, month, 'kept')}
      />
    </Tile>
  );
}

type UnpaidProps = { envelope: Envelope; before: string; month: Month };

/** Kept aside last month and never paid. Asked about once. */
export function UnpaidTile({ envelope: { id, name, amount }, before, month }: UnpaidProps) {
  const db = useDb();
  return (
    <Tile className="gap-3 rounded-3xl p-4">
      <Lines
        title={`Nothing was paid for ${name} in ${before}`}
        lines={[`Keep ${formatRupees(amount)} aside from this month’s budget?`]}
      />
      <View className="flex-row gap-2">
        <Button
          label="Not needed"
          accessibilityLabel={`${name} isn’t needed`}
          className="flex-1"
          onPress={() => closeEnvelope(db, id, true)}
        />
        <Button
          label="Keep it aside"
          accessibilityLabel={`Keep ${name} aside this month`}
          className="flex-1"
          onPress={() => moveEnvelope(db, id, month)}
        />
      </View>
    </Tile>
  );
}

const describe = ({ amount, used, closed, many, left }: Envelope) => {
  if (used === 0) {
    if (closed) return `Not used. ${formatRupees(amount)} is back in everyday`;
    return many ? `${formatRupees(amount)} kept aside` : `${formatRupees(amount)}, not paid yet`;
  }
  if (used > amount)
    return `${formatRupees(used)} spent, ${formatRupees(used - amount)} more than planned`;
  if (!closed)
    return left === 0
      ? `All ${formatRupees(amount)} used`
      : `${formatRupees(used)} of ${formatRupees(amount)} used`;
  const back = amount - used;
  return back > 0
    ? `${formatRupees(used)} spent. ${formatRupees(back)} is back in everyday`
    : `${formatRupees(used)} spent`;
};

/** What only this month has, and how much of it is used. */
export function Envelopes({
  month,
  envelopes,
  aside,
}: {
  month: Month;
  envelopes: Envelope[];
  aside: number;
}) {
  const db = useDb();
  if (envelopes.length === 0) return null;
  const name = shortName(month);
  return (
    <>
      <View className="mx-0.5 mt-1.5 flex-row justify-between gap-3">
        <Text accessibilityRole="header" className="font-semibold text-sub text-muted">
          Only {name === 'the month' ? 'this month' : name}
        </Text>
        <Text className="shrink text-right font-semibold text-sub text-muted">
          {aside > 0 ? `${formatRupees(aside)} still kept aside` : 'Nothing kept aside now'}
        </Text>
      </View>
      {envelopes.map((e) => {
        const bill = !e.many && e.used === 0;
        const verb = e.closed ? 'Undo' : bill ? 'Mark paid' : 'It’s over';
        return (
          <Tile key={e.id} className="flex-row items-center gap-3 py-2.5 pl-3.5 pr-2.5">
            <Lines title={e.name} lines={[describe(e)]} quiet={e.closed} />
            {/* Paid in full, there is nothing to take back. */}
            {!(e.closed && e.used >= e.amount) && (
              <Button
                label={verb}
                accessibilityLabel={`${e.name}: ${verb}`}
                size="small"
                onPress={() => {
                  if (!e.closed && bill) {
                    // It may have cost more or less, so the amount is checked first.
                    router.push({ pathname: '/expense', params: { paid: String(e.id) } });
                  } else closeEnvelope(db, e.id, !e.closed);
                }}
              />
            )}
          </Tile>
        );
      })}
    </>
  );
}
