import { and, asc, eq, inArray } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';

import { ALONG, type CardKind, type Diet, type MealType } from './constants';
import { getNamer, type BothNames } from './names';
import { dishes, dishMealTypes, dishPairings, pairings } from './schema';

export type CardOption = BothNames & { id: string; isDefault: boolean };
/** A side for rice or roti, with the bases it suits. */
export type BaseExtra = CardOption & { baseIds: string[] };

/**
 * One card in a deck. For a `dish`, the options are its sides. For a `curry`,
 * they are the bases to eat it with.
 */
export type MealCard = {
  kind: CardKind;
  id: string;
  name: string;
  /** The same name in the other language. */
  other: string;
  about: string;
  diet: Diet;
  options: CardOption[];
  /** For a curry: what can go along with it, such as chaaru or curd. */
  along: BaseExtra[];
};

export function getMealCards(db: SyncDb, mealType: MealType): MealCard[] {
  const both = getNamer(db);
  const dishRows = db
    .select({ dish: dishes })
    .from(dishes)
    .innerJoin(dishMealTypes, eq(dishMealTypes.dishId, dishes.id))
    .where(eq(dishMealTypes.mealType, mealType))
    .orderBy(asc(dishes.name))
    .all()
    .map((r) => r.dish);

  const baseIds = dishRows.filter((d) => d.isBase).map((d) => d.id);
  const dishIds = dishRows.filter((d) => !d.isBase).map((d) => d.id);

  const sideRows = dishIds.length
    ? db
        .select({
          dishId: dishPairings.dishId,
          pairing: pairings,
          isDefault: dishPairings.isDefault,
        })
        .from(dishPairings)
        .innerJoin(pairings, eq(pairings.id, dishPairings.pairingId))
        .where(and(eq(dishPairings.role, 'extra'), inArray(dishPairings.dishId, dishIds)))
        .orderBy(asc(dishPairings.sortOrder))
        .all()
    : [];

  const curryRows = baseIds.length
    ? db
        .select({ base: dishes, pairing: pairings, isDefault: dishPairings.isDefault })
        .from(dishPairings)
        .innerJoin(pairings, eq(pairings.id, dishPairings.pairingId))
        .innerJoin(dishes, eq(dishes.id, dishPairings.dishId))
        .where(and(eq(dishPairings.role, 'main'), inArray(dishPairings.dishId, baseIds)))
        .orderBy(asc(pairings.name), asc(dishes.name))
        .all()
    : [];

  const along = baseIds.length ? getBaseExtras(db).filter((e) => ALONG.includes(e.id)) : [];
  const cards = new Map<string, MealCard>();

  for (const dish of dishRows) {
    const { id, about, diet, isBase } = dish;
    if (isBase) continue;
    cards.set(`dish:${id}`, {
      kind: 'dish',
      id,
      ...both(dish),
      about,
      diet,
      options: [],
      along: [],
    });
  }
  for (const { dishId, pairing, isDefault } of sideRows) {
    cards.get(`dish:${dishId}`)?.options.push({ id: pairing.id, ...both(pairing), isDefault });
  }
  for (const { base, pairing, isDefault } of curryRows) {
    const key = `curry:${pairing.id}`;
    let card = cards.get(key);
    if (!card) {
      const { id, about, diet } = pairing;
      card = { kind: 'curry', id, ...both(pairing), about, diet, options: [], along };
      cards.set(key, card);
    }
    card.options.push({ id: base.id, ...both(base), isDefault });
  }

  return [...cards.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export type CardReader = (meal: MealType) => MealCard[];

/** Reads each meal's cards at most once, for work that looks at them many times. */
export function readCards(db: SyncDb): CardReader {
  const read = new Map<MealType, MealCard[]>();
  return (meal) => {
    const cards = read.get(meal) ?? getMealCards(db, meal);
    read.set(meal, cards);
    return cards;
  };
}

/** Sides that go with rice or roti when there is a curry, such as rasam or curd. */
export function getBaseExtras(db: SyncDb): BaseExtra[] {
  const both = getNamer(db);
  const extras = new Map<string, BaseExtra>();
  for (const { baseId, pairing } of db
    .select({ baseId: dishes.id, pairing: pairings })
    .from(dishPairings)
    .innerJoin(dishes, eq(dishes.id, dishPairings.dishId))
    .innerJoin(pairings, eq(pairings.id, dishPairings.pairingId))
    .where(and(eq(dishPairings.role, 'extra'), eq(dishes.isBase, true)))
    .orderBy(asc(dishes.id), asc(dishPairings.sortOrder))
    .all()) {
    const extra = extras.get(pairing.id);
    if (extra) extra.baseIds.push(baseId);
    else {
      extras.set(pairing.id, {
        id: pairing.id,
        ...both(pairing),
        isDefault: false,
        baseIds: [baseId],
      });
    }
  }
  return [...extras.values()];
}
