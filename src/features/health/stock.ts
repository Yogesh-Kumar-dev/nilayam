import { eq, gte } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';
import {
  addDays,
  dayKey,
  daysBetween,
  formatDayFrom,
  minuteOf,
  timeOn,
  WEEKDAYS,
  weekdayOf,
} from '@/shared/lib/dates';

import {
  dosesOn,
  getMedicines,
  isDue,
  saveMedicine,
  type DoseLog,
  type Medicine,
  type MedicineInput,
} from './medicines';
import { doseLogs, medicineStock } from './schema';

export type Stock = typeof medicineStock.$inferSelect;
export type Forecast = {
  left: number;
  /** The last day there is some to take. Null when nothing is left. */
  lastDay: string | null;
  buyOn: string;
  /** When a guess is worth counting: few enough to count, and early enough to matter. */
  askOn: string | null;
  /** What it needs today. */
  state: 'low' | 'count' | null;
};
export type StockOf = Forecast & { medicine: Medicine; stock: Stock };

export const DAYS_BEFORE = [2, 5, 7];
/** What you can see through a bottle, as a share of a full one. */
export const LEVELS = [
  { share: 0.75, label: 'Most' },
  { share: 0.5, label: 'Half' },
  { share: 0.25, label: 'A little' },
] as const;
const EASY_TO_COUNT = 20;
/** About ten years, so a tiny dose from a big pack can't run for ever. */
const FAR = 3650;

const tidy = (n: number) => Math.round(n * 100) / 100;

/** Reads "120" or "0.5". Null for anything that isn't an amount. */
export function readAmount(text: string): number | null {
  const typed = text.trim().replace(',', '.');
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(typed)) return null;
  return Number(typed);
}

/** What the dose says is used, such as 1 from "1 tablet". A strength in mg says nothing about that. */
export function readDose(dose: string): string {
  const match = /^\s*(½|1\/2|half\b|\d+(?:\.\d+)?)\s*(\S*)/i.exec(dose);
  if (!match || /^(mg|mcg|µg|ug|g|gm|iu|%|\/|-|x)/i.test(match[2])) return '';
  return /^\d+(\.\d+)?$/.test(match[1]) ? match[1] : '0.5';
}

/** Doses used since the count. One nobody marked counts from the day after, so it errs early. */
function usedSince(medicine: Medicine, stock: Stock, logs: readonly DoseLog[], today: string) {
  const { countedOn, countedAt } = stock;
  let used = 0;
  for (let day = countedOn; day <= today; day = addDays(day, 1)) {
    for (const d of dosesOn([medicine], logs, day)) {
      if (d.outcome === 'skipped') continue;
      const later =
        d.outcome === 'taken'
          ? day > countedOn || (d.takenAt ?? 0) > countedAt
          : day < today && (day > countedOn || d.addedAt * 1000 <= timeOn(day, d.minuteOfDay));
      if (later) used++;
    }
  }
  return used;
}

/** How long it lasts from here. */
export function forecast(
  medicine: Medicine,
  stock: Stock,
  logs: readonly DoseLog[],
  today: string,
): Forecast {
  const { amount, each, guess, daysBefore, quietOn } = stock;
  const own = logs.filter((l) => l.medicineId === medicine.id);
  const left = tidy(Math.max(0, amount - usedSince(medicine, stock, own, today) * each));
  const few = Math.min(EASY_TO_COUNT, Math.floor(amount / each / 2));

  let doses = Math.floor(left / each + 1e-9);
  let lastDay: string | null = null;
  let askOn: string | null = null;
  for (let day = today, i = 0; doses > 0 && i < FAR; day = addDays(day, 1), i++) {
    if (guess && !askOn && doses <= few) askOn = day;
    const needs =
      day === today
        ? dosesOn([medicine], own, day).filter(
            (d) => d.outcome === null && d.addedAt * 1000 <= timeOn(day, d.minuteOfDay),
          ).length
        : isDue(medicine, day)
          ? medicine.times.length
          : 0;
    if (needs > 0) lastDay = day;
    doses -= needs;
  }
  const buyOn = lastDay ? addDays(lastDay, -daysBefore) : today;
  const due = buyOn <= today ? 'low' : askOn && askOn <= today ? 'count' : null;
  return { left, lastDay, buyOn, askOn, state: quietOn === today ? null : due };
}

/** Every ongoing medicine that is counted. A short course ends by itself, so it never is. */
export function getStocks(db: SyncDb, today: string): StockOf[] {
  const stocks = db.select().from(medicineStock).all();
  if (stocks.length === 0) return [];
  const since = stocks.map((s) => s.countedOn).sort()[0];
  const logs = db.select().from(doseLogs).where(gte(doseLogs.day, since)).all();
  return getMedicines(db).flatMap((medicine) => {
    const stock = stocks.find((s) => s.medicineId === medicine.id);
    return stock && medicine.endsOn === null
      ? [{ medicine, stock, ...forecast(medicine, stock, logs, today) }]
      : [];
  });
}

export type Count = { amount: number; guess: boolean; pack?: number };

/** Writes down how many there are now, after counting or buying. */
export function setCount(db: SyncDb, medicineId: number, count: Count, now: number) {
  db.update(medicineStock)
    .set({ ...count, countedOn: dayKey(new Date(now)), countedAt: minuteOf(now), quietOn: null })
    .where(eq(medicineStock.medicineId, medicineId))
    .run();
}

/** Nothing more about buying today. Only for those that ask today. */
export function quietStocks(db: SyncDb, day: string, medicineId?: number) {
  getStocks(db, day)
    .filter((s) => s.state !== null && (medicineId ?? s.medicine.id) === s.medicine.id)
    .forEach((s) =>
      db
        .update(medicineStock)
        .set({ quietOn: day })
        .where(eq(medicineStock.medicineId, s.medicine.id))
        .run(),
    );
}

/** `keep` goes on counting from what is there. */
export type StockInput =
  | 'off'
  | { keep: true; each: number; daysBefore: number }
  | { amount: number; guess: boolean; pack: number; each: number; daysBefore: number };

/** Saves a medicine with what is at home. */
export function saveWithStock(
  db: SyncDb,
  input: MedicineInput,
  stock: StockInput,
  now: number,
  id?: number,
): number {
  const today = dayKey(new Date(now));
  return db.transaction((tx) => {
    // What was used so far went by the old times, so settle that before they change.
    const before =
      id === undefined ? undefined : getStocks(tx, today).find((s) => s.medicine.id === id);
    const medicineId = saveMedicine(tx, input, id);
    const mine = eq(medicineStock.medicineId, medicineId);
    if (stock === 'off' || input.endsOn !== null) {
      tx.delete(medicineStock).where(mine).run();
      return medicineId;
    }
    if ('keep' in stock) {
      if (!before) return medicineId;
      const { each, daysBefore } = stock;
      const was = before.medicine;
      const changed =
        each !== before.stock.each ||
        input.daysMask !== was.daysMask ||
        input.startsOn !== was.startsOn ||
        input.times.join() !== was.times.join();
      if (changed)
        setCount(tx, medicineId, { amount: before.left, guess: before.stock.guess }, now);
      tx.update(medicineStock).set({ each, daysBefore }).where(mine).run();
      return medicineId;
    }
    const values = { ...stock, countedOn: today, countedAt: minuteOf(now), quietOn: null };
    tx.insert(medicineStock)
      .values({ medicineId, ...values })
      .onConflictDoUpdate({ target: medicineStock.medicineId, set: values })
      .run();
    return medicineId;
  });
}

/** "Sunday 2 May" */
export const longDay = (day: string, today: string) =>
  `${WEEKDAYS[weekdayOf(day)]} ${formatDayFrom(day, today)}`;

/** "runs out on Sunday", as said on `day`. */
export function runsOut(last: string | null, day: string): string {
  if (!last || last < day) return 'has run out';
  const away = daysBetween(day, last);
  if (away < 2) return `runs out ${away === 0 ? 'today' : 'tomorrow'}`;
  return `runs out on ${away < 7 ? WEEKDAYS[weekdayOf(last)] : longDay(last, day)}`;
}

/** "119 left", "About 60 left" or "None left" */
export const describeLeft = ({ left, stock }: Pick<StockOf, 'left' | 'stock'>) =>
  left === 0 ? 'None left' : `${stock.guess ? 'About ' : ''}${left} left`;

/** When it lasts until, and when it says so. */
export function describeForecast(f: Forecast, today: string): string {
  if (!f.lastDay) return 'Nothing left to take. Buy more now.';
  if (f.askOn && f.askOn < f.buyOn) {
    return f.askOn <= today
      ? 'Count them once, so the reminder comes on the right day.'
      : `On ${longDay(f.askOn, today)} I’ll ask you to count them, when there are only a few.`;
  }
  const until = `Enough until ${longDay(f.lastDay, today)}.`;
  return f.buyOn <= today
    ? `${until} Buy more now.`
    : `${until} I’ll remind you on ${longDay(f.buyOn, today)}.`;
}
