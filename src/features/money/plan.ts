import { and, eq, gte, lte, notInArray } from 'drizzle-orm';

import type { Occasion } from '@/features/devotion/occasions';
import type { SyncDb } from '@/shared/db/types';
import { formatDay, MONTHS } from '@/shared/lib/dates';

import {
  getEnvelopes,
  getFestivals,
  isPlanned,
  markPlanned,
  outsideEnvelopes,
  type Envelope,
} from './envelopes';
import { getSetBudget, getSpent, setMonthBudget } from './money';
import { getMoneySettings, monthBefore, monthOf, type Month } from './months';
import { daysOf, describeRegular, getRegulars } from './regulars';
import { envelopes } from './schema';

/** "January", or "the month" when it starts on another day. */
export const shortName = ({ start }: Month) =>
  start.endsWith('-01') ? MONTHS[Number(start.slice(5, 7)) - 1] : 'the month';

export type FixedLine = { id: number; name: string; when: string; amount: number };
export type MonthPlan = {
  month: Month;
  before: Month;
  fixed: FixedLine[];
  envelopes: Envelope[];
  /** What everyday money starts at, or null when there is nothing to go by. */
  everyday: number | null;
  /** Everyday money spent the month before. */
  spentBefore: number;
  festivals: Occasion[];
};

/** With fewer days written down, a month says too little about the next one. */
const ENOUGH_DAYS = 10;

/** What a month will need, before it is spent. */
export function getPlan(db: SyncDb, today: string): MonthPlan {
  const { startDay } = getMoneySettings(db);
  const month = monthOf(today, startDay);
  const before = monthBefore(month, startDay);
  const fixed = getRegulars(db).flatMap((r): FixedLine[] => {
    const days = daysOf(r, month.start, month.end).filter((d) => !d.skipped);
    if (days.length === 0) return [];
    const on =
      r.unit === 'month' && days.length === 1 ? formatDay(days[0].day) : describeRegular(r);
    return [
      {
        id: r.id,
        name: r.name,
        when: r.fixed ? on : `${on}, about this much`,
        amount: days.reduce((sum, d) => sum + d.amount, 0),
      },
    ];
  });
  const kept = getEnvelopes(db, month);
  const spent = outsideEnvelopes(
    getSpent(db, before.start, before.end).filter((s) => s.from !== 'regular'),
    getEnvelopes(db, before),
  );
  const spentBefore = spent.reduce((sum, s) => sum + s.amount, 0);
  const set = getSetBudget(db, month);
  const rest =
    set === null ? null : set - [...fixed, ...kept].reduce((sum, { amount }) => sum + amount, 0);
  const known = new Set(spent.map((s) => s.day)).size >= ENOUGH_DAYS;
  return {
    month,
    before,
    fixed,
    envelopes: kept,
    everyday:
      !isPlanned(db, month) && known ? spentBefore : rest !== null && rest > 0 ? rest : null,
    spentBefore,
    festivals: getFestivals(db, month, today, kept),
  };
}

export type PlanItem = {
  /** Only for one that is saved already. */
  id?: number;
  name: string;
  amount: number;
  many: boolean;
  occasionId: number | null;
};

/** Keeps the envelopes, and sets the budget to everything together. */
export function savePlan(db: SyncDb, month: Month, items: readonly PlanItem[], total: number) {
  db.transaction((tx) => {
    const ids = items.flatMap((i) => (i.id === undefined ? [] : [i.id]));
    // What was paid from one that is taken off stays, as everyday spending.
    tx.delete(envelopes)
      .where(
        and(
          gte(envelopes.month, month.start),
          lte(envelopes.month, month.end),
          notInArray(envelopes.id, ids),
        ),
      )
      .run();
    for (const { id, name, amount, many, occasionId } of items) {
      const values = { name: name.trim(), amount, many, occasionId };
      if (id === undefined)
        tx.insert(envelopes)
          .values({ ...values, month: month.start })
          .run();
      else tx.update(envelopes).set(values).where(eq(envelopes.id, id)).run();
    }
    setMonthBudget(tx, month, total);
    markPlanned(tx, month, 'planned');
  });
}
