import { and, eq } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';

import { MEAL_TYPES, type Diet, type MealType, type NeverReason } from './constants';
import { getMealCards, type MealCard } from './queries';
import {
  dishPreferencePairings,
  dishPreferences,
  pairingPreferenceBases,
  pairingPreferences,
} from './schema';

/** Enough different picks to fill a week without a repeat. */
export const PICKS_FOR_A_WEEK = 7;

export type CardRef = Pick<MealCard, 'kind' | 'id'>;
export type NeverCard = { card: MealCard; meals: MealType[]; reason: NeverReason | null };

const keyOf = (ref: CardRef) => `${ref.kind}:${ref.id}`;

const ALLOWED: Record<Diet, readonly Diet[]> = {
  veg: ['veg'],
  egg: ['veg', 'egg'],
  nonveg: ['veg', 'egg', 'nonveg'],
};

export const isAllowed = (diet: Diet, food: Diet) => ALLOWED[diet].includes(food);

// ------------------------------------------------------------------- Writing

/** Saves a like with what goes with it: sides for a dish, bases for a curry. */
export function saveLike(db: SyncDb, meal: MealType, ref: CardRef, optionIds: readonly string[]) {
  db.transaction((tx) => {
    clearPreference(tx, meal, ref);
    if (ref.kind === 'dish') {
      const { id } = tx
        .insert(dishPreferences)
        .values({ dishId: ref.id, mealType: meal, status: 'liked' })
        .returning({ id: dishPreferences.id })
        .get();
      if (optionIds.length === 0) return;
      tx.insert(dishPreferencePairings)
        .values(optionIds.map((pairingId) => ({ preferenceId: id, pairingId })))
        .run();
      return;
    }
    if (optionIds.length === 0) throw new Error('A curry needs rice, roti or both');
    const { id } = tx
      .insert(pairingPreferences)
      .values({ pairingId: ref.id, mealType: meal, status: 'liked' })
      .returning({ id: pairingPreferences.id })
      .get();
    tx.insert(pairingPreferenceBases)
      .values(optionIds.map((dishId) => ({ preferenceId: id, dishId })))
      .run();
  });
}

/** Hides a card at every meal, whichever deck it was swiped in. */
export function saveNever(db: SyncDb, meal: MealType, ref: CardRef) {
  db.transaction((tx) => {
    clearPreference(tx, meal, ref);
    if (ref.kind === 'dish') {
      tx.insert(dishPreferences)
        .values({ dishId: ref.id, mealType: meal, status: 'never' })
        .run();
    } else {
      tx.insert(pairingPreferences)
        .values({ pairingId: ref.id, mealType: meal, status: 'never' })
        .run();
    }
  });
}

export function setNeverReason(db: SyncDb, meal: MealType, ref: CardRef, reason: NeverReason) {
  if (ref.kind === 'dish') {
    db.update(dishPreferences)
      .set({ reason })
      .where(
        and(
          eq(dishPreferences.dishId, ref.id),
          eq(dishPreferences.mealType, meal),
          eq(dishPreferences.status, 'never'),
        ),
      )
      .run();
  } else {
    db.update(pairingPreferences)
      .set({ reason })
      .where(
        and(
          eq(pairingPreferences.pairingId, ref.id),
          eq(pairingPreferences.mealType, meal),
          eq(pairingPreferences.status, 'never'),
        ),
      )
      .run();
  }
}

/** Forgets a like or a never, so the card returns to the deck. */
export function clearPreference(db: SyncDb, meal: MealType, ref: CardRef) {
  if (ref.kind === 'dish') {
    db.delete(dishPreferences)
      .where(and(eq(dishPreferences.dishId, ref.id), eq(dishPreferences.mealType, meal)))
      .run();
  } else {
    db.delete(pairingPreferences)
      .where(and(eq(pairingPreferences.pairingId, ref.id), eq(pairingPreferences.mealType, meal)))
      .run();
  }
}

/** Takes a card off the never list, wherever it was put there. */
export function restoreNever(db: SyncDb, ref: CardRef) {
  if (ref.kind === 'dish') {
    db.delete(dishPreferences)
      .where(and(eq(dishPreferences.dishId, ref.id), eq(dishPreferences.status, 'never')))
      .run();
  } else {
    db.delete(pairingPreferences)
      .where(and(eq(pairingPreferences.pairingId, ref.id), eq(pairingPreferences.status, 'never')))
      .run();
  }
}

// ------------------------------------------------------------------- Reading

type Saved = {
  key: string;
  mealType: MealType;
  status: 'liked' | 'never';
  reason: NeverReason | null;
  options: Set<string>;
};

function readPreferences(db: SyncDb): Saved[] {
  const saved = new Map<string, Saved>();

  const add = (
    ref: CardRef,
    row: Pick<Saved, 'mealType' | 'status' | 'reason'>,
    option: string | null,
  ) => {
    const key = keyOf(ref);
    const mapKey = `${key}@${row.mealType}`;
    let entry = saved.get(mapKey);
    if (!entry) {
      entry = { key, ...row, options: new Set() };
      saved.set(mapKey, entry);
    }
    if (option) entry.options.add(option);
  };

  for (const { p, option } of db
    .select({ p: dishPreferences, option: dishPreferencePairings.pairingId })
    .from(dishPreferences)
    .leftJoin(dishPreferencePairings, eq(dishPreferencePairings.preferenceId, dishPreferences.id))
    .all()) {
    const { mealType, status, reason } = p;
    add({ kind: 'dish', id: p.dishId }, { mealType, status, reason }, option);
  }

  for (const { p, option } of db
    .select({ p: pairingPreferences, option: pairingPreferenceBases.dishId })
    .from(pairingPreferences)
    .leftJoin(
      pairingPreferenceBases,
      eq(pairingPreferenceBases.preferenceId, pairingPreferences.id),
    )
    .all()) {
    const { mealType, status, reason } = p;
    add({ kind: 'curry', id: p.pairingId }, { mealType, status, reason }, option);
  }

  return [...saved.values()];
}

/** A steady but mixed order, so a deck isn't alphabetical or all one kind. */
function mixedOrder(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  }
  return (hash ^ (hash >>> 13)) >>> 0;
}

/** Cards still to decide on for a meal. */
export function getDeck(db: SyncDb, meal: MealType, diet: Diet): MealCard[] {
  const decided = new Set(
    readPreferences(db)
      .filter((p) => p.status === 'never' || p.mealType === meal)
      .map((p) => p.key),
  );
  return getMealCards(db, meal)
    .filter((c) => isAllowed(diet, c.diet) && !decided.has(keyOf(c)))
    .sort((a, b) => mixedOrder(meal + keyOf(a)) - mixedOrder(meal + keyOf(b)));
}

const neverKeys = (preferences: Saved[]) =>
  new Set(preferences.filter((p) => p.status === 'never').map((p) => p.key));

/** `dish:<id>` or `curry:<id>` for everything on the never list. */
export const getNeverKeys = (db: SyncDb) => neverKeys(readPreferences(db));

/** Liked cards for each meal. Each card's options are marked as chosen. */
export function getPicks(db: SyncDb, diet: Diet): Record<MealType, MealCard[]> {
  const preferences = readPreferences(db);
  const never = neverKeys(preferences);

  const picksFor = (meal: MealType) => {
    const liked = new Map(
      preferences
        .filter((p) => p.status === 'liked' && p.mealType === meal && !never.has(p.key))
        .map((p) => [p.key, p.options]),
    );
    if (liked.size === 0) return [];
    return getMealCards(db, meal)
      .filter((c) => liked.has(keyOf(c)) && isAllowed(diet, c.diet))
      .map((c) => ({
        ...c,
        options: c.options.map((o) => ({
          ...o,
          isDefault: liked.get(keyOf(c))?.has(o.id) ?? false,
        })),
      }));
  };

  return {
    breakfast: picksFor('breakfast'),
    lunch: picksFor('lunch'),
    snack: picksFor('snack'),
    dinner: picksFor('dinner'),
  };
}

export function getNevers(db: SyncDb): NeverCard[] {
  const nevers = readPreferences(db).filter((p) => p.status === 'never');
  if (nevers.length === 0) return [];

  const found = new Map<string, NeverCard>();
  for (const meal of MEAL_TYPES) {
    for (const card of getMealCards(db, meal)) {
      for (const p of nevers) {
        if (p.key !== keyOf(card) || p.mealType !== meal) continue;
        const existing = found.get(p.key);
        if (existing) {
          existing.meals.push(meal);
          existing.reason ??= p.reason;
        } else {
          found.set(p.key, { card, meals: [meal], reason: p.reason });
        }
      }
    }
  }
  return [...found.values()].sort((a, b) => a.card.name.localeCompare(b.card.name));
}
