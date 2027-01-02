import { and, asc, eq } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';
import { hasDay, weekdayOf } from '@/shared/lib/dates';

import type { DoseOutcome } from './constants';
import { doseLogs, healthIssues, medicines, medicineTimes } from './schema';

export type Medicine = typeof medicines.$inferSelect & {
  /** In order through the day. */
  times: number[];
  issueName: string | null;
};
export type MedicineInput = Pick<
  Medicine,
  'name' | 'dose' | 'issueId' | 'food' | 'startsOn' | 'endsOn' | 'daysMask' | 'remind' | 'times'
>;

export type Dose = {
  medicineId: number;
  name: string;
  dose: string;
  food: Medicine['food'];
  issueName: string | null;
  minuteOfDay: number;
  remind: boolean;
  /** When the medicine was added, in seconds. */
  addedAt: number;
  /** Null while it is still waiting. */
  outcome: DoseOutcome | null;
  /** When it was marked as taken or skipped. */
  takenAt: number | null;
};
export type DoseLog = typeof doseLogs.$inferSelect;

export function getMedicines(db: SyncDb): Medicine[] {
  const times = db.select().from(medicineTimes).orderBy(asc(medicineTimes.minuteOfDay)).all();
  return db
    .select({ medicine: medicines, issueName: healthIssues.name })
    .from(medicines)
    .leftJoin(healthIssues, eq(healthIssues.id, medicines.issueId))
    .orderBy(asc(medicines.name), asc(medicines.id))
    .all()
    .map(({ medicine, issueName }) => ({
      ...medicine,
      issueName,
      times: times.filter((t) => t.medicineId === medicine.id).map((t) => t.minuteOfDay),
    }));
}

/** Adds a medicine, or changes the one with this id. Doses already taken stay. */
export function saveMedicine(db: SyncDb, { times, ...input }: MedicineInput, id?: number): number {
  if (times.length === 0) throw new Error('A medicine needs at least one time');
  const values = { ...input, name: input.name.trim(), dose: input.dose.trim() };
  return db.transaction((tx) => {
    let medicineId = id;
    if (medicineId === undefined) {
      medicineId = tx.insert(medicines).values(values).returning({ id: medicines.id }).get().id;
    } else {
      tx.update(medicines).set(values).where(eq(medicines.id, medicineId)).run();
      tx.delete(medicineTimes).where(eq(medicineTimes.medicineId, medicineId)).run();
    }
    const savedId = medicineId;
    tx.insert(medicineTimes)
      .values([...new Set(times)].map((minuteOfDay) => ({ medicineId: savedId, minuteOfDay })))
      .run();
    return savedId;
  });
}

/** Also deletes the record of its doses. */
export function deleteMedicine(db: SyncDb, id: number) {
  db.delete(medicines).where(eq(medicines.id, id)).run();
}

export const isFinished = (m: Pick<Medicine, 'endsOn'>, today: string) =>
  m.endsOn !== null && m.endsOn < today;

export const isDue = (m: Medicine, day: string) =>
  m.startsOn <= day && !isFinished(m, day) && hasDay(m.daysMask, weekdayOf(day));

/**
 * Everything to take on a day, in order. A dose already marked stays listed even
 * if the medicine has since been stopped or moved to another time.
 */
export function dosesOn(all: readonly Medicine[], logs: readonly DoseLog[], day: string): Dose[] {
  const doses = all.flatMap((m) => {
    const about = {
      medicineId: m.id,
      name: m.name,
      food: m.food,
      issueName: m.issueName,
      remind: m.remind,
      addedAt: m.createdAt,
    };
    const marked = logs.filter((log) => log.medicineId === m.id && log.day === day);
    const waiting = isDue(m, day)
      ? m.times.filter((time) => !marked.some((log) => log.minuteOfDay === time))
      : [];
    return [
      ...marked.map(({ dose, minuteOfDay, takenAt, outcome }) => ({
        ...about,
        dose,
        minuteOfDay,
        takenAt,
        outcome,
      })),
      ...waiting.map((minuteOfDay) => ({
        ...about,
        dose: m.dose,
        minuteOfDay,
        takenAt: null,
        outcome: null,
      })),
    ];
  });
  return doses.sort((a, b) => a.minuteOfDay - b.minuteOfDay || a.name.localeCompare(b.name));
}

export const getDoses = (db: SyncDb, day: string): Dose[] =>
  dosesOn(getMedicines(db), db.select().from(doseLogs).where(eq(doseLogs.day, day)).all(), day);

/** Records a dose as taken or skipped. The first answer stands until it is undone. */
export function markDose(
  db: SyncDb,
  day: string,
  dose: Dose,
  takenAt: number,
  outcome: DoseOutcome = 'taken',
) {
  const { medicineId, minuteOfDay } = dose;
  db.insert(doseLogs)
    .values({ medicineId, day, minuteOfDay, dose: dose.dose, takenAt, outcome })
    .onConflictDoNothing()
    .run();
}

export function undoDose(db: SyncDb, day: string, { medicineId, minuteOfDay }: Dose) {
  db.delete(doseLogs)
    .where(
      and(
        eq(doseLogs.medicineId, medicineId),
        eq(doseLogs.day, day),
        eq(doseLogs.minuteOfDay, minuteOfDay),
      ),
    )
    .run();
}
