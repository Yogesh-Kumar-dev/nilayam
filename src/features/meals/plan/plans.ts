import { and, desc, eq, gt, lte } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';
import { addDays, hasDay } from '@/shared/lib/dates';

import { ALONG, type Diet } from '../constants';
import { getNeverKeys, getPicks } from '../preferences';
import {
  planEntries,
  planEntryDishes,
  planEntryPairings,
  weekPlans,
} from '../schema';
import { getSuitability } from '../suitability';
import { fillPlaces, mealKey, sameMeal, type Meal, type Place } from './fill';
import { getSlots, type Slot } from './slots';

type Plan = typeof weekPlans.$inferSelect;
export type PlannedPlace = Place & { slot: Slot };
export type Week = {
  plan: Plan | null;
  /** Every mealtime of the week in order, planned or not. */
  places: PlannedPlace[];
};

const placeKey = (p: { weekday: number; slotId: string }) => `${p.weekday}:${p.slotId}`;
const nextMonday = (week: string) => addDays(week, 7);

// ------------------------------------------------------------ Finding a plan

const latestRepeating = (db: SyncDb, week: string): Plan | undefined =>
  db
    .select()
    .from(weekPlans)
    .where(and(eq(weekPlans.repeats, true), lte(weekPlans.startsOn, week)))
    .orderBy(desc(weekPlans.startsOn))
    .limit(1)
    .get();

/** The usual week: what repeats, ignoring changes made for this week only. */
function usualPlan(db: SyncDb, week: string): Plan | null {
  const plan = latestRepeating(db, week);
  return plan && (plan.endsBefore === null || plan.endsBefore > week) ? plan : null;
}

const planStarting = (db: SyncDb, week: string, repeats: boolean): Plan | null =>
  db
    .select()
    .from(weekPlans)
    .where(and(eq(weekPlans.startsOn, week), eq(weekPlans.repeats, repeats)))
    .get() ?? null;

const planFor = (db: SyncDb, week: string) =>
  planStarting(db, week, false) ?? usualPlan(db, week);

// ------------------------------------------------------------------- Reading

function readMeals(db: SyncDb, planId: number): Map<string, Meal> {
  const meals = new Map<string, Meal>();
  const byEntry = new Map<number, Meal>();
  for (const entry of db.select().from(planEntries).where(eq(planEntries.planId, planId)).all()) {
    const meal: Meal = { dishIds: [], mainId: null, extraIds: [] };
    meals.set(placeKey(entry), meal);
    byEntry.set(entry.id, meal);
  }
  for (const { row } of db
    .select({ row: planEntryDishes })
    .from(planEntryDishes)
    .innerJoin(planEntries, eq(planEntries.id, planEntryDishes.entryId))
    .where(eq(planEntries.planId, planId))
    .all()) {
    byEntry.get(row.entryId)?.dishIds.push(row.dishId);
  }
  for (const { row } of db
    .select({ row: planEntryPairings })
    .from(planEntryPairings)
    .innerJoin(planEntries, eq(planEntries.id, planEntryPairings.entryId))
    .where(eq(planEntries.planId, planId))
    .all()) {
    const meal = byEntry.get(row.entryId);
    if (!meal) continue;
    if (row.role === 'main') meal.mainId = row.pairingId;
    else meal.extraIds.push(row.pairingId);
  }
  // In the order they are offered, with any others first.
  for (const meal of byEntry.values()) {
    meal.extraIds.sort((a, b) => ALONG.indexOf(a) - ALONG.indexOf(b));
  }
  return meals;
}

/**
 * A meal built on something swiped away as "never", outside the diet, or left
 * out for a health issue reads as empty, and sides left out are dropped from
 * the plate. The rows stay, so changing any of those brings the meal back.
 */
function readWeek(db: SyncDb, plan: Plan | null, diet: Diet): Week {
  const meals = plan ? readMeals(db, plan.id) : new Map<string, Meal>();
  const never = getNeverKeys(db);
  const suitability = getSuitability(db, diet);
  const slots = getSlots(db).filter((s) => s.enabled);
  const places = [0, 1, 2, 3, 4, 5, 6].flatMap((weekday) =>
    slots
      .filter((slot) => hasDay(slot.daysMask, weekday))
      .map((slot) => {
        const saved = meals.get(placeKey({ weekday, slotId: slot.id }));
        const meal = saved && !never.has(mealKey(saved)) ? suitability.meal(saved) : null;
        return {
          weekday,
          slotId: slot.id,
          mealType: slot.mealType,
          slot,
          meal,
        };
      }),
  );
  return { plan, places };
}

export const getWeek = (db: SyncDb, week: string, diet: Diet): Week =>
  readWeek(db, planFor(db, week), diet);

/** Whether a plan carries on after this week. */
export const isRepeating = (db: SyncDb, week: string) => usualPlan(db, nextMonday(week)) !== null;

/** The meals in `week` that differ from what was usual the week before. */
export function getChanges(db: SyncDb, week: string, diet: Diet): Set<string> {
  const before = addDays(week, -7);
  const usual = readWeek(db, usualPlan(db, before) ?? planFor(db, before), diet).places;
  const usualMeals = new Map(usual.map((p) => [placeKey(p), p.meal]));
  return new Set(
    getWeek(db, week, diet)
      .places.filter((p) => !sameMeal(p.meal, usualMeals.get(placeKey(p))))
      .map(placeKey),
  );
}

export const isChanged = (changes: Set<string>, place: Place) => changes.has(placeKey(place));

// ------------------------------------------------------------------- Writing

function writeMeal(db: SyncDb, planId: number, at: Pick<Place, 'weekday' | 'slotId'>, meal: Meal) {
  db.delete(planEntries)
    .where(
      and(
        eq(planEntries.planId, planId),
        eq(planEntries.weekday, at.weekday),
        eq(planEntries.slotId, at.slotId),
      ),
    )
    .run();
  const { id: entryId } = db
    .insert(planEntries)
    .values({ planId, weekday: at.weekday, slotId: at.slotId })
    .returning({ id: planEntries.id })
    .get();
  db.insert(planEntryDishes)
    .values(meal.dishIds.map((dishId) => ({ entryId, dishId })))
    .run();
  const served = [
    ...(meal.mainId ? [{ entryId, pairingId: meal.mainId, role: 'main' as const }] : []),
    ...meal.extraIds.map((pairingId) => ({ entryId, pairingId, role: 'extra' as const })),
  ];
  if (served.length > 0) db.insert(planEntryPairings).values(served).run();
}

/** Makes an empty plan, replacing one of the same kind that starts that week. */
function newPlan(
  db: SyncDb,
  startsOn: string,
  repeats: boolean,
  endsBefore: string | null = null,
): number {
  db.delete(weekPlans)
    .where(and(eq(weekPlans.startsOn, startsOn), eq(weekPlans.repeats, repeats)))
    .run();
  return db
    .insert(weekPlans)
    .values({ startsOn, repeats, endsBefore })
    .returning({ id: weekPlans.id })
    .get().id;
}

function copyMeals(db: SyncDb, fromId: number, toId: number) {
  for (const [key, meal] of readMeals(db, fromId)) {
    const split = key.indexOf(':');
    writeMeal(db, toId, { weekday: Number(key.slice(0, split)), slotId: key.slice(split + 1) }, meal);
  }
}

function fillPlan(db: SyncDb, plan: Plan, diet: Diet, random?: () => number) {
  const { places } = readWeek(db, plan, diet);
  for (const place of fillPlaces(places, getPicks(db, diet), random)) {
    writeMeal(db, plan.id, place, place.meal);
  }
}

/**
 * Plans a week from your picks, replacing what was there. The first plan
 * repeats. After that it is for this week only, unless a plan that repeats
 * already starts that week.
 */
export function planWeek(db: SyncDb, week: string, diet: Diet, random?: () => number) {
  db.transaction((tx) => {
    const oneOff = planStarting(tx, week, false);
    const repeating = planStarting(tx, week, true);
    const repeats = !oneOff && (repeating !== null || !latestRepeating(tx, week));
    newPlan(tx, week, repeats, repeating?.endsBefore);
    const plan = planStarting(tx, week, repeats);
    if (plan) fillPlan(tx, plan, diet, random);
  });
}

/** Fills only the empty meals of a week. */
export function fillGaps(db: SyncDb, week: string, diet: Diet, random?: () => number) {
  db.transaction((tx) => {
    const plan = planFor(tx, week);
    if (plan) fillPlan(tx, plan, diet, random);
  });
}

/** Copies the week before, for this week only. */
export function copyLastWeek(db: SyncDb, week: string) {
  db.transaction((tx) => {
    const from = planFor(tx, addDays(week, -7));
    if (from) copyMeals(tx, from.id, newPlan(tx, week, false));
  });
}

export type Scope = 'week' | 'every';
type Change = Pick<Place, 'weekday' | 'slotId'> & { week: string; meal: Meal; scope: Scope };

/** Changes one meal, for this week or for the same day every week from now on. */
export function saveMeal(db: SyncDb, { week, meal, scope, ...at }: Change) {
  db.transaction((tx) => {
    const oneOff = planStarting(tx, week, false);
    const usual = usualPlan(tx, week);

    if (scope === 'week' || !usual) {
      if (oneOff) return writeMeal(tx, oneOff.id, at, meal);
      if (!usual) return;
      const onlyThisWeek = usual.startsOn === week && !isRepeating(tx, week);
      if (onlyThisWeek) return writeMeal(tx, usual.id, at, meal);
      const id = newPlan(tx, week, false);
      copyMeals(tx, usual.id, id);
      return writeMeal(tx, id, at, meal);
    }

    const before = readMeals(tx, usual.id).get(placeKey(at));
    let usualId = usual.id;
    if (usual.startsOn !== week) {
      usualId = newPlan(tx, week, true, usual.endsBefore);
      copyMeals(tx, usual.id, usualId);
    }
    writeMeal(tx, usualId, at, meal);
    if (oneOff) writeMeal(tx, oneOff.id, at, meal);

    // Later weeks already planned follow along, unless that meal was changed there.
    for (const later of tx.select().from(weekPlans).where(gt(weekPlans.startsOn, week)).all()) {
      if (sameMeal(readMeals(tx, later.id).get(placeKey(at)), before)) {
        writeMeal(tx, later.id, at, meal);
      }
    }
  });
}

/** Turns repeating on or off from next week. This week stays as it is. */
export function setRepeating(db: SyncDb, week: string, on: boolean) {
  const next = nextMonday(week);
  db.transaction((tx) => {
    if (!on) {
      tx.delete(weekPlans)
        .where(and(eq(weekPlans.repeats, true), gt(weekPlans.startsOn, week)))
        .run();
      const plan = usualPlan(tx, week);
      if (plan) tx.update(weekPlans).set({ endsBefore: next }).where(eq(weekPlans.id, plan.id)).run();
      return;
    }
    const usual = usualPlan(tx, week);
    if (usual) {
      tx.update(weekPlans).set({ endsBefore: null }).where(eq(weekPlans.id, usual.id)).run();
      return;
    }
    const current = planFor(tx, week);
    if (current) copyMeals(tx, current.id, newPlan(tx, week, true));
  });
}

/** Whether a changed week becomes the usual one, or is just for that week. */
export function setKept(db: SyncDb, week: string, keep: boolean) {
  db.transaction((tx) => {
    const plan = planStarting(tx, week, !keep);
    if (!plan) return;
    copyMeals(tx, plan.id, newPlan(tx, week, keep));
    tx.delete(weekPlans).where(eq(weekPlans.id, plan.id)).run();
  });
}

/** Drops what was planned specially for a week, so the usual one applies. */
export function resetWeek(db: SyncDb, week: string) {
  db.delete(weekPlans).where(eq(weekPlans.startsOn, week)).run();
}
