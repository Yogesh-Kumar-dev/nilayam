import { router } from 'expo-router';
import { Fragment } from 'react';

import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { addDays, dayOfMonth, formatDay, WEEKDAYS, weekdayOf } from '@/shared/lib/dates';
import { formatRupees } from '@/shared/lib/money';
import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/empty';
import { GroupTitle, Lines, LinkRow, Tile } from '@/shared/ui/tile';

import { Payment } from '../components/payment';
import { getSummary } from '../money';
import { daysOf, describeRegular, getRegulars, priceOn, skipDay, type Regular } from '../regulars';

const add = () => router.push('/edit-regular');
const nth = (n: number) =>
  `${n}${n > 10 && n < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

function describe(r: Regular): string {
  const how = describeRegular(r);
  if (r.unit === 'month') return `${how}, on the ${nth(dayOfMonth(r.startsOn))}`;
  if (r.unit === 'week') return `${how}, on ${WEEKDAYS[weekdayOf(r.startsOn)]}`;
  return how;
}

export function RegularsTab({ today }: { today: string }) {
  const { regulars, kept } = useQuery((d) => ({
    regulars: getRegulars(d),
    kept: getSummary(d, today).kept,
  }));
  if (regulars.length === 0) {
    return (
      <Empty
        title="No regulars yet"
        text="Add what you pay for again and again, such as milk, wifi or the newspaper. Each one is counted by itself."
        action={{ label: 'Add a regular', onPress: add }}
      />
    );
  }
  const going = regulars.filter((r) => r.endedOn === null);
  const groups = [
    { label: 'By the day', items: going.filter((r) => r.unit === 'day') },
    { label: 'By the week', items: going.filter((r) => r.unit === 'week') },
    { label: 'By the month', items: going.filter((r) => r.unit === 'month') },
    { label: 'Stopped', items: regulars.filter((r) => r.endedOn !== null) },
  ];
  return (
    <>
      <Tile>
        <Lines
          title={`${formatRupees(kept)} still to come`}
          lines={['This month, already kept aside']}
        />
      </Tile>
      {groups.map(({ label, items }) =>
        items.length === 0 ? null : (
          <Fragment key={label}>
            <GroupTitle label={label} />
            {items.map((r) => (
              <RegularRow key={r.id} regular={r} today={today} />
            ))}
          </Fragment>
        ),
      )}
      <Button label="Add a regular" main onPress={add} />
      {groups[0].items.length > 0 && (
        <LinkRow
          label="Going away?"
          detail="Skip them all"
          onPress={() => router.push('/going-away')}
        />
      )}
    </>
  );
}

function RegularRow({ regular, today }: { regular: Regular; today: string }) {
  const db = useDb();
  const { id, kind, name, unit, fixed, endedOn } = regular;
  const price = priceOn(regular, today);
  const tomorrow = addDays(today, 1);
  const next =
    unit === 'day' && endedOn === null ? daysOf(regular, tomorrow, tomorrow)[0] : undefined;
  return (
    <Payment
      kind={kind}
      name={name}
      quiet={endedOn !== null}
      line={
        endedOn !== null
          ? `Until ${formatDay(endedOn)}`
          : next?.skipped
            ? 'Skipped tomorrow'
            : next
              ? `${formatRupees(price)}, ${describe(regular).replace(/^Every/, 'every')}`
              : `${describe(regular)}${fixed ? '' : ', about this much'}`
      }
      amount={price}
      onPress={() => router.push({ pathname: '/regular', params: { id: String(id) } })}
      side={
        next && (
          <Button
            label={next.skipped ? 'Undo' : 'Skip tomorrow'}
            accessibilityLabel={
              next.skipped ? `Don’t skip ${name} tomorrow` : `Skip ${name} tomorrow`
            }
            size="small"
            onPress={() => skipDay(db, id, tomorrow, !next.skipped)}
          />
        )
      }
    />
  );
}
