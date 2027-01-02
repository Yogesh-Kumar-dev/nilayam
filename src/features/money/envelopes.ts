import { and, asc, eq, gte, inArray, lte } from 'drizzle-orm';

import { getOccasions, type Occasion } from '@/features/devotion/occasions';
import { thingHistory } from '@/features/household/schema';
import type { SyncDb } from '@/shared/db/types';
import { getValue, setValue } from '@/shared/db/values';
import { daysBetween } from '@/shared/lib/dates';

import type { Month } from './months';
import { envelopes, expenses } from './schema';

type Saved = typeof envelopes.$inferSelect;
/** Money kept aside for something that only this month has. */
export type Envelope = Saved & {
  /** What was paid from it, even when that is more than was in it. */
  used: number;
  /** Still in it. Nothing once it is over. */
  left: number;
};

const withUsed = (db: SyncDb, saved: Saved[]): Envelope[] => {
  const ids = saved.map((e) => e.id);
  if (ids.length === 0) return [];
  const paid = [
    ...db
      .select({ id: expenses.envelopeId, amount: expenses.amount })
      .from(expenses)
      .where(inArray(expenses.envelopeId, ids))
      .all(),
    ...db
      .select({ id: thingHistory.envelopeId, amount: thingHistory.cost })
      .from(thingHistory)
      .where(inArray(thingHistory.envelopeId, ids))
      .all(),
  ];
  return saved.map((e) => {
    const used = paid.reduce((sum, p) => sum + (p.id === e.id ? (p.amount ?? 0) : 0), 0);
    return { ...e, used, left: e.closed ? 0 : Math.max(0, e.amount - used) };
  });
};

export const getEnvelopes = (db: SyncDb, { start, end }: Month): Envelope[] =>
  withUsed(
    db,
    db
      .select()
      .from(envelopes)
      .where(and(gte(envelopes.month, start), lte(envelopes.month, end)))
      .orderBy(asc(envelopes.id))
      .all(),
  );
export const getEnvelope = (db: SyncDb, id: number): Envelope | undefined =>
  withUsed(db, db.select().from(envelopes).where(eq(envelopes.id, id)).all())[0];

/** Over, so what is left in it goes back to everyday money. */
export const closeEnvelope = (db: SyncDb, id: number, closed: boolean) =>
  db.update(envelopes).set({ closed }).where(eq(envelopes.id, id)).run();

/** How much of its amount the month really gives it. */
export const takenBy = (e: Envelope) => (e.closed ? Math.min(e.used, e.amount) : e.amount);

/**
 * What is paid from everyday money. An envelope pays first, in the order things were
 * bought, and only what it can't cover is left here.
 */
export function outsideEnvelopes<
  T extends { amount: number; day: string; envelopeId: number | null },
>(spent: readonly T[], all: readonly Envelope[]): T[] {
  const left = new Map(all.map((e) => [e.id, e.amount]));
  return [...spent]
    .sort((a, b) => a.day.localeCompare(b.day))
    .flatMap((item) => {
      const has = item.envelopeId === null ? undefined : left.get(item.envelopeId);
      if (item.envelopeId === null || has === undefined) return [item];
      const covered = Math.min(has, item.amount);
      left.set(item.envelopeId, has - covered);
      return covered < item.amount ? [{ ...item, amount: item.amount - covered }] : [];
    })
    .reverse();
}

/** Last month's that nobody paid anything from, such as a bill put off. A festival is over. */
export const getUnpaid = (db: SyncDb, before: Month) =>
  getEnvelopes(db, before).filter((e) => !e.closed && e.used === 0 && e.occasionId === null);

/** Keeps it aside in a later month instead. */
export function moveEnvelope(db: SyncDb, id: number, { start }: Month) {
  db.update(envelopes).set({ month: start }).where(eq(envelopes.id, id)).run();
}

/** Festivals and poojas still to come this month that have no envelope. */
export const getFestivals = (
  db: SyncDb,
  { end }: Month,
  today: string,
  taken: readonly { occasionId: number | null }[],
): Occasion[] =>
  getOccasions(db).filter(
    (o) => o.day >= today && o.day <= end && !taken.some((t) => t.occasionId === o.id),
  );

const PLANNED = 'money.planned';
/** Whether the month was planned, or left as it was. By its first day. */
type How = 'planned' | 'kept';
const getAnswers = (db: SyncDb) => getValue<Partial<Record<string, How>>>(db, PLANNED, {});
export const markPlanned = (db: SyncDb, { start }: Month, how: How) =>
  setValue(db, PLANNED, { ...getAnswers(db), [start]: how });

/** After this many days it is no longer the start of the month, so it stops asking. */
const ASK_DAYS = 7;
export const isPlanned = (db: SyncDb, { start }: Month) => getAnswers(db)[start] === 'planned';
export const asksForPlan = (db: SyncDb, { start }: Month, today: string) =>
  !getAnswers(db)[start] && daysBetween(start, today) < ASK_DAYS;
