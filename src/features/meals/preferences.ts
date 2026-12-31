import { and, desc, eq } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';

import { CHAARU, LATER_DAYS, LIKE_CHAARU, MEAL_TYPES, type Diet, type MealType, type NeverReason } from './constants';
import { getMealCards, readCards, type CardReader, type MealCard } from './queries';
import {
  dishPreferencePairings,
  dishPreferences,
  pairingPreferenceBases,
  pairingPreferenceExtras,
  pairingPreferences,
} from './schema';
import { getSuitability } from './suitability';
import { getTiffinAtNight, getTiffins, keptUnder } from './tiffin';

/** Enough different picks to fill a week without a repeat. */
export const PICKS_FOR_A_WEEK = 7;

export type CardRef = Pick<MealCard, 'kind' | 'id'>;
export type NeverCard = {
  card: MealCard;
  meals: MealType[];
  reason: NeverReason | null;
  /** For one kept for later: when it returns to the deck, in milliseconds. */
  backAt: number | null;
};

export const keyOf = (ref: CardRef) => `${ref.kind}:${ref.id}`;

// ------------------------------------------------------------------- Writing

/**
 * Saves a like with what goes with it: sides for a dish, bases for a curry. A curry
 * can also have something along with it.
 */
export function saveLike(
  db: SyncDb,
  meal: MealType,
  ref: CardRef,
  optionIds: readonly string[],
  alongIds: readonly string[] = [],
) {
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
    if (alongIds.length === 0) return;
    tx.insert(pairingPreferenceExtras)
      .values(alongIds.map((pairingId) => ({ preferenceId: id, pairingId })))
      .run();
  });
}

/** Hides a card at every meal, whichever deck it was swiped in. For good, unless the reason is `later`. */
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
      .set({ reason, updatedAt: Math.floor(Date.now() / 1000) })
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
      .set({ reason, updatedAt: Math.floor(Date.now() / 1000) })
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
  backAt: number | null;
  options: Set<string>;
  along: Set<string>;
};

const backAtOf = (p: { reason: NeverReason | null; updatedAt: number }) =>
  p.reason === 'later' ? p.updatedAt * 1000 + LATER_DAYS * 86_400_000 : null;

/** What was decided. A dish kept for later counts as undecided again once its time is up. */
function readPreferences(db: SyncDb): Saved[] {
  const saved = new Map<string, Saved>();

  const add = (
    ref: CardRef,
    row: Pick<Saved, 'mealType' | 'status' | 'reason' | 'backAt'>,
    option: string | null,
  ) => {
    const key = keyOf(ref);
    const mapKey = `${key}@${row.mealType}`;
    let entry = saved.get(mapKey);
    if (!entry) {
      entry = { key, ...row, options: new Set(), along: new Set() };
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
    add({ kind: 'dish', id: p.dishId }, { mealType, status, reason, backAt: backAtOf(p) }, option);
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
    add({ kind: 'curry', id: p.pairingId }, { mealType, status, reason, backAt: backAtOf(p) }, option);
  }

  for (const { p, extra } of db
    .select({ p: pairingPreferences, extra: pairingPreferenceExtras.pairingId })
    .from(pairingPreferences)
    .innerJoin(
      pairingPreferenceExtras,
      eq(pairingPreferenceExtras.preferenceId, pairingPreferences.id),
    )
    .all()) {
    saved.get(`${keyOf({ kind: 'curry', id: p.pairingId })}@${p.mealType}`)?.along.add(extra);
  }

  const now = Date.now();
  return [...saved.values()].filter((p) => p.backAt === null || p.backAt > now);
}

/** A steady but mixed order, so a deck isn't alphabetical or all one kind. */
export function mixedOrder(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  }
  return (hash ^ (hash >>> 13)) >>> 0;
}

/** Cards still to decide on for a meal. */
export function getDeck(db: SyncDb, meal: MealType, diet: Diet): MealCard[] {
  // Breakfast dishes, if that is what you have at night.
  const kept = keptUnder(db, meal);
  const all = kept === meal ? getMealCards(db, meal) : getTiffins(db);
  const decided = new Set(
    readPreferences(db)
      .filter((p) => p.status === 'never' || p.mealType === kept)
      .map((p) => p.key),
  );
  return getSuitability(db, diet)
    .cards(all)
    .filter((c) => !decided.has(keyOf(c)))
    .sort((a, b) => mixedOrder(meal + keyOf(a)) - mixedOrder(meal + keyOf(b)));
}

const neverKeys = (preferences: Saved[]) =>
  new Set(preferences.filter((p) => p.status === 'never').map((p) => p.key));

/** `dish:<id>` or `curry:<id>` for everything on the never list. */
export const getNeverKeys = (db: SyncDb) => neverKeys(readPreferences(db));

/** Liked cards for each meal. Each card's options are marked as chosen. */
export function getPicks(
  db: SyncDb,
  diet: Diet,
  cards: CardReader = readCards(db),
): Record<MealType, MealCard[]> {
  const preferences = readPreferences(db);
  const never = neverKeys(preferences);
  const suitability = getSuitability(db, diet);

  const picksFor = (meal: MealType) => {
    const liked = new Map(
      preferences
        .filter((p) => p.status === 'liked' && p.mealType === meal && !never.has(p.key))
        .map((p) => [p.key, p]),
    );
    if (liked.size === 0) return [];
    const chosen = cards(meal)
      .filter((c) => liked.has(keyOf(c)))
      .map((c) => ({
        ...c,
        options: c.options.map((o) => ({
          ...o,
          isDefault: liked.get(keyOf(c))?.options.has(o.id) ?? false,
        })),
        along: c.along.map((o) => ({
          ...o,
          isDefault: liked.get(keyOf(c))?.along.has(o.id) ?? false,
        })),
      }));
    return suitability.cards(chosen);
  };

  const breakfast = picksFor('breakfast');
  const tiffins = getTiffinAtNight(db) && new Set(getTiffins(db, cards).map(keyOf));
  return {
    breakfast,
    lunch: picksFor('lunch'),
    snack: picksFor('snack'),
    dinner: tiffins ? breakfast.filter((c) => tiffins.has(keyOf(c))) : picksFor('dinner'),
  };
}

/**
 * What the last curry liked for this meal had along with it, so the next card starts the
 * same. Whether to have chaaru comes from the last one that isn't runny itself.
 */
export function getLastAlong(db: SyncDb, meal: MealType): string[] {
  const liked = db
    .select()
    .from(pairingPreferences)
    .where(and(eq(pairingPreferences.mealType, meal), eq(pairingPreferences.status, 'liked')))
    .orderBy(desc(pairingPreferences.id))
    .all();
  const alongOf = (preference: (typeof liked)[number] | undefined) =>
    preference
      ? db
          .select({ id: pairingPreferenceExtras.pairingId })
          .from(pairingPreferenceExtras)
          .where(eq(pairingPreferenceExtras.preferenceId, preference.id))
          .all()
          .map((r) => r.id)
      : [];
  const chaaru = alongOf(liked.find((p) => !LIKE_CHAARU.has(p.pairingId))).includes(CHAARU);
  return [...(chaaru ? [CHAARU] : []), ...alongOf(liked[0]).filter((id) => id !== CHAARU)];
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
          existing.backAt ??= p.backAt;
        } else {
          found.set(p.key, { card, meals: [meal], reason: p.reason, backAt: p.backAt });
        }
      }
    }
  }
  return [...found.values()].sort((a, b) => a.card.name.localeCompare(b.card.name));
}
