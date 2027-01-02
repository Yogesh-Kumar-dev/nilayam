import { and, asc, desc, eq, gt, like, lt, lte } from 'drizzle-orm';

import { appMeta } from '@/shared/db/schema';
import type { SyncDb } from '@/shared/db/types';
import { addDays, hasDay } from '@/shared/lib/dates';

import { ALONG, type Diet } from '../constants';
import { planEntries, planEntryDishes, planEntryMore, planEntryPairings, weekPlans } from '../schema';
import { keyOf } from '../preferences';
import { getNotCooked } from '../queries';
import { forPlan, getTable, type Table } from '../table';
import {
  dishesOf,
  fillPlaces,
  keepDishes,
  lunchFor,
  sameChoice,
  type Choice,
  type Meal,
  type Place,
} from './fill';
import { correctPast, readPast } from './past';
import { getSlots, type Slot } from './slots';

type Plan = typeof weekPlans.$inferSelect;
export type PlannedPlace = Place & { slot: Slot };
export type Week = {
  plan: Plan | null;
  /** Every mealtime of the week in order, planned or not. */
  places: PlannedPlace[];
};

const placeKey = (p: { weekday: number; slotId: string }) => `${p.weekday}:${p.slotId}`;
const placeOf = (key: string) => {
  const split = key.indexOf(':');
  return { weekday: Number(key.slice(0, split)), slotId: key.slice(split + 1) };
};
const choiceOf = ({ meal, off }: Place): Choice | null => (meal ? { meal } : off ? { off } : null);
/** What was chosen for it. A dinner that follows lunch has nothing of its own. */
const ownChoice = (place: Place) => (place.sameAsLunch ? null : choiceOf(place));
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

const planFor = (db: SyncDb, week: string) => planStarting(db, week, false) ?? usualPlan(db, week);

// ------------------------------------------------------------------- Reading

function readChoices(db: SyncDb, planId: number): Map<string, Choice> {
  const choices = new Map<string, Choice>();
  const byEntry = new Map<number, Meal>();
  for (const entry of db.select().from(planEntries).where(eq(planEntries.planId, planId)).all()) {
    if (entry.off) {
      choices.set(placeKey(entry), { off: entry.off });
      continue;
    }
    const meal: Meal = { dishIds: [], mainId: null, extraIds: [] };
    choices.set(placeKey(entry), { meal });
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
  for (const { row } of db
    .select({ row: planEntryMore })
    .from(planEntryMore)
    .innerJoin(planEntries, eq(planEntries.id, planEntryMore.entryId))
    .where(eq(planEntries.planId, planId))
    .orderBy(asc(planEntryMore.position))
    .all()) {
    const meal = byEntry.get(row.entryId);
    if (meal) (meal.more ??= []).push({ kind: row.kind, id: row.itemId });
  }
  // In the order they are offered, with any others first.
  for (const meal of byEntry.values()) {
    meal.extraIds.sort((a, b) => ALONG.indexOf(a) - ALONG.indexOf(b));
  }
  return choices;
}

/**
 * A dish that nobody at home eats is left out, and a meal without any reads as empty: swiped away as "never", outside
 * the diet, or left out for a health issue. So does one the cook doesn't make. One that suits someone stays. Sides
 * that suit nobody are dropped from the plate. The rows stay, so changing any of
 * those brings the meal back.
 *
 * A dinner left empty is the same as lunch. It isn't written down, so it follows lunch
 * until someone chooses another. Not when everyone has tiffin at night.
 */
function readWeek(db: SyncDb, plan: Plan | null, table: Table): Week {
  const choices = plan ? readChoices(db, plan.id) : new Map<string, Choice>();
  const slots = getSlots(db).filter((s) => s.enabled);
  const off = getNotCooked(db);
  const places = [0, 1, 2, 3, 4, 5, 6].flatMap((weekday) =>
    slots
      .filter((slot) => hasDay(slot.daysMask, weekday))
      .map((slot) => {
        const choice = choices.get(placeKey({ weekday, slotId: slot.id }));
        const saved = choice && 'meal' in choice ? choice.meal : null;
        const cooked =
          saved && keepDishes(saved, (d) => !off.has(d.id) && !table.isNever(keyOf(d)));
        const meal =
          cooked &&
          table.fits.meal({ ...cooked, extraIds: cooked.extraIds.filter((id) => !off.has(id)) });
        return {
          weekday,
          slotId: slot.id,
          mealType: slot.mealType,
          slot,
          meal,
          off: choice && 'off' in choice ? choice.off : null,
        };
      }),
  );
  if (table.allTiffin) return { plan, places };
  return {
    plan,
    places: places.map((place) => {
      const lunch = place.meal || place.off ? undefined : lunchFor(places, place);
      return lunch ? { ...place, meal: lunch.meal, sameAsLunch: true } : place;
    }),
  };
}

export const getWeek = (
  db: SyncDb,
  week: string,
  diet: Diet,
  table: Table = getTable(db, diet),
): Week => {
  const { plan, places } = readWeek(db, planFor(db, week), table);
  // Days that are over are read from what was written down, not from the plan.
  const past = readPast(db, week, addDays(week, 6));
  const over = new Set(past.map((p) => p.weekday));
  return { plan, places: [...past, ...places.filter((p) => !over.has(p.weekday))] };
};

/** Whether anything is planned, without reading what. */
export const hasPlan = (db: SyncDb, week: string) => planFor(db, week) !== null;

/** Whether a plan carries on after this week. */
export const isRepeating = (db: SyncDb, week: string) => usualPlan(db, nextMonday(week)) !== null;

/** The meals in `week` that differ from what was usual the week before. */
export function getChanges(
  db: SyncDb,
  week: string,
  diet: Diet,
  table: Table = getTable(db, diet),
): Set<string> {
  const before = addDays(week, -7);
  const usual = readWeek(db, usualPlan(db, before) ?? planFor(db, before), table).places;
  const usualChoices = new Map(usual.map((p) => [placeKey(p), ownChoice(p)]));
  return new Set(
    getWeek(db, week, diet, table)
      .places.filter((p) => !sameChoice(ownChoice(p), usualChoices.get(placeKey(p))))
      .map(placeKey),
  );
}

export const isChanged = (changes: Set<string>, place: Place) => changes.has(placeKey(place));

// ------------------------------------------------------------------- Writing

/** Null leaves it undecided. */
function writeChoice(
  db: SyncDb,
  planId: number,
  at: Pick<Place, 'weekday' | 'slotId'>,
  choice: Choice | null,
) {
  db.delete(planEntries)
    .where(
      and(
        eq(planEntries.planId, planId),
        eq(planEntries.weekday, at.weekday),
        eq(planEntries.slotId, at.slotId),
      ),
    )
    .run();
  if (!choice) return;
  if ('off' in choice) {
    db.insert(planEntries)
      .values({ planId, weekday: at.weekday, slotId: at.slotId, off: choice.off })
      .run();
    return;
  }
  const { meal } = choice;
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
  const more = (meal.more ?? []).map(({ kind, id }, position) => ({
    entryId,
    kind,
    itemId: id,
    position,
  }));
  if (more.length > 0) db.insert(planEntryMore).values(more).run();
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

function copyChoices(db: SyncDb, fromId: number, toId: number) {
  for (const [key, choice] of readChoices(db, fromId)) writeChoice(db, toId, placeOf(key), choice);
}

function fillPlan(db: SyncDb, plan: Plan, diet: Diet, random?: () => number) {
  const table = getTable(db, diet);
  const { places } = readWeek(db, plan, table);
  for (const place of fillPlaces(places, forPlan(table), random, !table.allTiffin)) {
    writeChoice(db, plan.id, place, { meal: place.meal });
  }
}

/**
 * Plans a week from your picks, replacing what was there. The first plan
 * repeats. After that it is for this week only, unless a plan that repeats
 * already starts that week. Meals nobody is cooking stay that way.
 */
export function planWeek(db: SyncDb, week: string, diet: Diet, random?: () => number) {
  db.transaction((tx) => {
    const oneOff = planStarting(tx, week, false);
    const repeating = planStarting(tx, week, true);
    const repeats = !oneOff && (repeating !== null || !latestRepeating(tx, week));
    const current = planFor(tx, week);
    const offs = current
      ? [...readChoices(tx, current.id)].filter(([, choice]) => 'off' in choice)
      : [];
    newPlan(tx, week, repeats, repeating?.endsBefore);
    const plan = planStarting(tx, week, repeats);
    if (plan) offs.forEach(([key, choice]) => writeChoice(tx, plan.id, placeOf(key), choice));
    if (plan) fillPlan(tx, plan, diet, random);
  });
}

/** Opens a week with nothing in it, to choose every meal by hand. Only for that week. */
export const startEmpty = (db: SyncDb, week: string) =>
  db.transaction((tx) => {
    newPlan(tx, week, false);
  });

/** Whether there is a usual week to go back to. */
export const hasUsual = (db: SyncDb, week: string) => usualPlan(db, week) !== null;

/**
 * Fills only what isn't decided in a week, from a day on. Weeks before it stay as they
 * were. One left open just for this week is filled just for this week.
 */
export function fillGaps(db: SyncDb, week: string, diet: Diet, from = 0, random?: () => number) {
  db.transaction((tx) => {
    const table = getTable(tx, diet);
    const { places } = getWeek(tx, week, diet, table);
    const usual = new Set(
      readWeek(tx, usualPlan(tx, week), table).places.filter(choiceOf).map(placeKey),
    );
    const filled = fillPlaces(places, forPlan(table), random, !table.allTiffin);
    for (const { weekday, slotId, meal } of filled) {
      if (weekday < from) continue;
      const scope = usual.has(placeKey({ weekday, slotId })) ? 'week' : 'every';
      change(tx, { week, weekday, slotId, scope }, { meal });
    }
  });
}

export type Better = Place & {
  meal: Meal;
  /** Who the meal planned now isn't for. */
  who: string[];
  scope: Scope;
};

/**
 * Planned meals that aren't for someone, with one that suits more people. A week filled
 * before the family answered has these, and so does one when somebody comes home. Days
 * before `from` have been eaten, so they are left alone. What only bothers a visitor is
 * for that week alone. Nothing changes until `suitEveryone`.
 */
export function getBetterMeals(
  db: SyncDb,
  week: string,
  diet: Diet,
  from = 0,
  table: Table = getTable(db, diet),
): Better[] {
  if (table.eaters.length < 2) return [];
  const { places } = getWeek(db, week, diet, table);
  const leftOut = ({ meal, mealType, sameAsLunch }: Place) => {
    // Swapping lunch swaps a dinner that follows it.
    if (!meal || mealType === 'snack' || sameAsLunch) return [];
    // One dish they eat is enough.
    return table.eaters.filter((e) =>
      dishesOf(meal).every((dish) => {
        const view = table.viewOf(e, dish, mealType);
        return view === 'not' || view === 'cant';
      }),
    );
  };
  const before = new Map(places.map((p) => [placeKey(p), leftOut(p)]));
  const open = places.map((p) =>
    p.weekday >= from && before.get(placeKey(p))?.length ? { ...p, meal: null } : p,
  );
  // Meals that were empty all along are for `fillGaps`.
  return fillPlaces(open, forPlan(table), () => 0.5).flatMap((p) => {
    const now = before.get(placeKey(p)) ?? [];
    if (leftOut(p).length >= now.length) return [];
    const scope = now.every((e) => e.visits) ? 'week' : 'every';
    return [{ ...p, who: now.map((e) => e.name), scope }];
  });
}

/** Swaps only those, and leaves every other meal as it was. */
export function suitEveryone(db: SyncDb, week: string, better: readonly Better[]) {
  db.transaction((tx) => {
    better.forEach(({ weekday, slotId, meal, scope }) =>
      change(tx, { week, weekday, slotId, scope }, { meal }),
    );
  });
}

// "Leave it" lasts until the meals or the people change.
const LEFT = 'meals.left_as_is.';
const markOf = (better: readonly Better[]) =>
  better.map((b) => `${placeKey(b)}:${b.who.join('+')}`).join('|');

export const isLeft = (db: SyncDb, week: string, better: readonly Better[]) =>
  db
    .select()
    .from(appMeta)
    .where(eq(appMeta.key, LEFT + week))
    .get()?.value === markOf(better);

export function leaveAsIs(db: SyncDb, week: string, better: readonly Better[]) {
  db.transaction((tx) => {
    tx.delete(appMeta)
      .where(and(like(appMeta.key, `${LEFT}%`), lt(appMeta.key, LEFT + addDays(week, -7))))
      .run();
    tx.insert(appMeta)
      .values({ key: LEFT + week, value: markOf(better) })
      .onConflictDoUpdate({ target: appMeta.key, set: { value: markOf(better) } })
      .run();
  });
}

/** Copies a week into another, for that week only. Days that are over are as they turned out. */
export function copyWeek(db: SyncDb, from: string, to: string) {
  db.transaction((tx) => {
    const plan = planFor(tx, from);
    const choices = plan ? readChoices(tx, plan.id) : new Map<string, Choice>();
    const slots = new Set(getSlots(tx).map((s) => s.id));
    for (const place of readPast(tx, from, addDays(from, 6))) {
      const choice = choiceOf(place);
      if (!slots.has(place.slotId) || !choice) continue;
      if (place.sameAsLunch) choices.delete(placeKey(place));
      else choices.set(placeKey(place), choice);
    }
    if (!plan && choices.size === 0) return;
    const id = newPlan(tx, to, false);
    for (const [key, choice] of choices) writeChoice(tx, id, placeOf(key), choice);
  });
}
export const copyLastWeek = (db: SyncDb, week: string) => copyWeek(db, addDays(week, -7), week);

/** Whether a week was changed just for itself, which copying into it would replace. */
export const hasOwnPlan = (db: SyncDb, week: string) => planStarting(db, week, false) !== null;

export type Scope = 'week' | 'every';
type At = Pick<Place, 'weekday' | 'slotId'> & { week: string; scope: Scope };

/**
 * Changes one meal, for this week or for the same day every week from now on. Null
 * takes the dish off and leaves it to be decided.
 */
export const saveChoice = (db: SyncDb, at: At, choice: Choice | null) =>
  db.transaction((tx) => change(tx, at, choice));

function change(tx: SyncDb, { week, scope, ...at }: At, choice: Choice | null) {
  // A day that is over is only put right, and no plan changes with it.
  if (correctPast(tx, addDays(week, at.weekday), at.slotId, choice)) return;
  const oneOff = planStarting(tx, week, false);
  const usual = usualPlan(tx, week);

  if (scope === 'week' || !usual) {
    if (oneOff) return writeChoice(tx, oneOff.id, at, choice);
    if (!usual) return;
    const onlyThisWeek = usual.startsOn === week && !isRepeating(tx, week);
    if (onlyThisWeek) return writeChoice(tx, usual.id, at, choice);
    const id = newPlan(tx, week, false);
    copyChoices(tx, usual.id, id);
    return writeChoice(tx, id, at, choice);
  }

  const before = readChoices(tx, usual.id).get(placeKey(at));
  let usualId = usual.id;
  if (usual.startsOn !== week) {
    usualId = newPlan(tx, week, true, usual.endsBefore);
    copyChoices(tx, usual.id, usualId);
  }
  writeChoice(tx, usualId, at, choice);
  if (oneOff) writeChoice(tx, oneOff.id, at, choice);

  // Later weeks already planned follow along, unless that meal was changed there.
  for (const later of tx.select().from(weekPlans).where(gt(weekPlans.startsOn, week)).all()) {
    if (sameChoice(readChoices(tx, later.id).get(placeKey(at)), before)) {
      writeChoice(tx, later.id, at, choice);
    }
  }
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
      if (plan)
        tx.update(weekPlans).set({ endsBefore: next }).where(eq(weekPlans.id, plan.id)).run();
      return;
    }
    const usual = usualPlan(tx, week);
    if (usual) {
      tx.update(weekPlans).set({ endsBefore: null }).where(eq(weekPlans.id, usual.id)).run();
      return;
    }
    const current = planFor(tx, week);
    if (current) copyChoices(tx, current.id, newPlan(tx, week, true));
  });
}

/** Whether a changed week becomes the usual one, or is just for that week. */
export function setKept(db: SyncDb, week: string, keep: boolean) {
  db.transaction((tx) => {
    const plan = planStarting(tx, week, !keep);
    if (!plan) return;
    copyChoices(tx, plan.id, newPlan(tx, week, keep));
    tx.delete(weekPlans).where(eq(weekPlans.id, plan.id)).run();
  });
}

/** Drops what was planned specially for a week, so the usual one applies. */
export function resetWeek(db: SyncDb, week: string) {
  db.delete(weekPlans).where(eq(weekPlans.startsOn, week)).run();
}
