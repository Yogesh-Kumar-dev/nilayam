import { and, asc, eq, gte, lte } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';
import { addDays, daysBetween, mondayOf, weekdayOf } from '@/shared/lib/dates';

import { pastMeals } from '../schema';
import { dishesOf, lunchFor, type Choice, type Place } from './fill';
import type { Slot } from './slots';

type Row = typeof pastMeals.$inferSelect;
type PastPlace = Place & { slot: Slot };
type DatedPlace = PastPlace & { day: string };

const at = (day: string, slotId: string) =>
  and(eq(pastMeals.day, day), eq(pastMeals.slotId, slotId));

/** What is written down from one day to another, both included. Empty days aren't over yet. */
export function readPast(db: SyncDb, from: string, to: string): DatedPlace[] {
  const places = db
    .select()
    .from(pastMeals)
    .where(and(gte(pastMeals.day, from), lte(pastMeals.day, to)))
    .orderBy(asc(pastMeals.day), asc(pastMeals.minuteOfDay), asc(pastMeals.slotId))
    .all()
    .map(({ day, slotId, mealType, name, minuteOfDay, meal, off, sameAsLunch }) => ({
      day,
      sameAsLunch,
      weekday: weekdayOf(day),
      slotId,
      mealType,
      slot: { id: slotId, mealType, name, minuteOfDay, daysMask: 127, enabled: true },
      meal,
      off,
    }));
  const byDay = new Map<string, typeof places>();
  places.forEach((p) => byDay.set(p.day, [...(byDay.get(p.day) ?? []), p]));
  return places.map(({ sameAsLunch, ...place }) => {
    if (!sameAsLunch) return place;
    const lunch = lunchFor(byDay.get(place.day) ?? [], place);
    return lunch ? { ...place, meal: lunch.meal, sameAsLunch } : place;
  });
}

export const writePast = (db: SyncDb, day: string, place: PastPlace) =>
  db
    .insert(pastMeals)
    .values({
      day,
      slotId: place.slotId,
      mealType: place.mealType,
      name: place.slot.name,
      minuteOfDay: place.slot.minuteOfDay,
      meal: place.sameAsLunch ? null : place.meal,
      off: place.off ?? null,
      sameAsLunch: place.sameAsLunch ?? false,
    })
    .onConflictDoNothing()
    .run();

/** Puts a day right that is over. False if it isn't written down yet. */
export function correctPast(
  db: SyncDb,
  day: string,
  slotId: string,
  choice: Choice | null,
): boolean {
  const places = readPast(db, day, day);
  const place = places.find((p) => p.slotId === slotId);
  if (!place) return false;
  const values: Pick<Row, 'meal' | 'off' | 'sameAsLunch'> = {
    meal: choice && 'meal' in choice ? choice.meal : null,
    off: choice && 'off' in choice ? choice.off : null,
    sameAsLunch: choice === null && place.mealType === 'dinner',
  };
  // Without lunch there is nothing to follow, so dinner keeps what it was.
  const dinner = places.find((p) => p.sameAsLunch);
  if (place.mealType === 'lunch' && !values.meal && dinner) {
    db.update(pastMeals)
      .set({ meal: dinner.meal, sameAsLunch: false })
      .where(at(day, dinner.slotId))
      .run();
  }
  db.update(pastMeals).set(values).where(at(day, slotId)).run();
  return true;
}

/** The Monday of the first week there is something to see from, before this one. */
export function firstPastWeek(db: SyncDb, today: string): string | null {
  const first = db.select().from(pastMeals).orderBy(asc(pastMeals.day)).limit(1).get();
  if (!first) return null;
  const week = mondayOf(first.day);
  return week < mondayOf(today) ? week : null;
}

/** How far back "last had" looks. */
const LOOK_BACK = 180;

/** The last day before today that each dish was on the plate, by its card's key. */
export function getLastHad(db: SyncDb, today: string): Map<string, string> {
  const last = new Map<string, string>();
  const rows = db
    .select({ day: pastMeals.day, meal: pastMeals.meal })
    .from(pastMeals)
    .where(and(gte(pastMeals.day, addDays(today, -LOOK_BACK)), lte(pastMeals.day, addDays(today, -1))))
    .orderBy(asc(pastMeals.day))
    .all();
  for (const { day, meal } of rows) {
    if (meal) dishesOf(meal).forEach((d) => last.set(`${d.kind}:${d.id}`, day));
  }
  return last;
}

/** "Yesterday", "5 days ago" or "3 weeks ago" */
export function formatAgo(day: string, today: string): string {
  const days = daysBetween(day, today);
  if (days < 2) return 'Yesterday';
  if (days < 21) return `${days} days ago`;
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30)} months ago`;
}
