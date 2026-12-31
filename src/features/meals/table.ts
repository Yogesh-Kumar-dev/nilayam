import { and, eq, isNotNull } from 'drizzle-orm';

import { getAvoidedFoods } from '@/features/health/issues';
import { contacts } from '@/features/household/schema';
import type { SyncDb } from '@/shared/db/types';

import { MEAL_TYPES, type Allergen, type Avoidable, type Diet, type MealType } from './constants';
import { avoidableLabels } from './labels';
import { mealKey, type Meal, type PlanCard, type Picks } from './plan/fill';
import {
  getNeverKeys,
  getPicks,
  keyOf,
  mixedOrder,
  PICKS_FOR_A_WEEK,
  type CardRef,
} from './preferences';
import { getMealCards, type MealCard } from './queries';
import { eaterAllergens, eaterAnswers, eaters } from './schema';
import { getSuitability, suiting } from './suitability';

/** Asked of each person. Snacks stay yours to choose. */
export const TABLE_MEALS = ['breakfast', 'lunch', 'dinner'] as const satisfies readonly MealType[];
export type TableMeal = (typeof TABLE_MEALS)[number];
export const isTableMeal = (meal: string): meal is TableMeal =>
  (TABLE_MEALS as readonly string[]).includes(meal);

const YOU = 'You';

// ------------------------------------------------------------------ Who eats

export type EaterInput = { atHome: boolean; away: boolean; diet: Diet; allergens: Allergen[] };

export function getEater(db: SyncDb, contactId: number): EaterInput | undefined {
  const row = db.select().from(eaters).where(eq(eaters.contactId, contactId)).get();
  if (!row) return undefined;
  const allergens = db
    .select()
    .from(eaterAllergens)
    .where(eq(eaterAllergens.contactId, contactId))
    .all()
    .map((r) => r.allergen);
  return { atHome: row.atHome, away: row.away, diet: row.diet, allergens };
}

export function saveEater(
  db: SyncDb,
  contactId: number,
  { atHome, away, diet, allergens }: EaterInput,
) {
  db.transaction((tx) => {
    const values = { atHome, away, diet };
    tx.insert(eaters)
      .values({ contactId, ...values })
      .onConflictDoUpdate({ target: eaters.contactId, set: values })
      .run();
    tx.delete(eaterAllergens).where(eq(eaterAllergens.contactId, contactId)).run();
    if (allergens.length === 0) return;
    tx.insert(eaterAllergens)
      .values(allergens.map((allergen) => ({ contactId, allergen })))
      .run();
  });
}

/** Someone's own answer about a dish. Theirs to change at any time. */
export function saveAnswer(
  db: SyncDb,
  contactId: number,
  { kind, id }: CardRef,
  eats: boolean | null,
) {
  if (eats === null) {
    db.delete(eaterAnswers)
      .where(
        and(
          eq(eaterAnswers.contactId, contactId),
          eq(eaterAnswers.kind, kind),
          eq(eaterAnswers.itemId, id),
        ),
      )
      .run();
    return;
  }
  db.insert(eaterAnswers)
    .values({ contactId, kind, itemId: id, eats })
    .onConflictDoUpdate({
      target: [eaterAnswers.contactId, eaterAnswers.kind, eaterAnswers.itemId],
      set: { eats },
    })
    .run();
}

// ----------------------------------------------------------------- The table

type Person = typeof contacts.$inferSelect;

export type Eater = {
  /** Null for you. */
  id: number | null;
  name: string;
  person: Person | undefined;
  diet: Diet;
  /** Never on a card they are asked about. */
  avoids: ReadonlySet<Avoidable>;
  answers: ReadonlyMap<string, boolean>;
  fits: ReturnType<typeof getSuitability>;
};

/** `cant`: an allergy, or outside what they eat. `null`: they haven't said. */
export type View = 'eats' | 'not' | 'cant' | null;

export type Table = {
  /** You first, then whoever lives here and isn't away. */
  eaters: Eater[];
  /** Lets through what suits at least one person. */
  fits: ReturnType<typeof suiting>;
  /** Whether you swiped it away and nobody else eats it. */
  isNever: (key: string) => boolean;
  /** What someone at home eats at a meal, with who it isn't for. */
  cards: Record<MealType, Required<PlanCard>[]>;
  viewOf: (eater: Eater, card: CardRef, meal: MealType) => View;
};

/** Everyone who eats at home, with what they have said about the dishes. */
export function getTable(db: SyncDb, diet: Diet): Table {
  const people = db.select().from(contacts).where(isNotNull(contacts.family)).all();
  const rows = db.select().from(eaters).all();
  const allergens = db.select().from(eaterAllergens).all();
  const answers = db.select().from(eaterAnswers).all();

  const others = people.flatMap((person): Eater[] => {
    const row = rows.find((r) => r.contactId === person.id);
    if (!row?.atHome || row.away || person.passed || person.family === 'you') return [];
    const avoids = new Set<Avoidable>(
      allergens.filter((a) => a.contactId === person.id).map((a) => a.allergen),
    );
    return [
      {
        id: person.id,
        name: person.name,
        person,
        diet: row.diet,
        avoids,
        answers: new Map(
          answers
            .filter((a) => a.contactId === person.id)
            .map((a) => [keyOf({ kind: a.kind, id: a.itemId }), a.eats]),
        ),
        fits: getSuitability(db, row.diet, { hide: avoids, warn: new Set() }),
      },
    ];
  });

  const me: Eater = {
    id: null,
    name: YOU,
    person: people.find((p) => p.family === 'you'),
    diet,
    avoids: getAvoidedFoods(db).hide,
    answers: new Map(),
    fits: getSuitability(db, diet),
  };
  const all = [me, ...others];
  const picks = getPicks(db, diet);
  const never = getNeverKeys(db);
  const liked = Object.fromEntries(
    MEAL_TYPES.map((meal) => [meal, new Set(picks[meal].map(keyOf))]),
  ) as Record<MealType, Set<string>>;
  const fits = suiting((kind, id) => all.some((e) => e.fits.allows(kind, id)));

  const viewOf = (eater: Eater, card: CardRef, meal: MealType): View => {
    if (!eater.fits.allows(card.kind === 'curry' ? 'pairing' : 'dish', card.id)) return 'cant';
    const key = keyOf(card);
    if (eater.id !== null) {
      const eats = eater.answers.get(key);
      return eats === undefined ? null : eats ? 'eats' : 'not';
    }
    return never.has(key) ? 'not' : liked[meal].has(key) ? 'eats' : null;
  };

  const cardsFor = (meal: MealType): Required<PlanCard>[] => {
    const asIs = (c: MealCard) => ({ ...c, against: [], unsure: 0 });
    if (others.length === 0 || !isTableMeal(meal)) return picks[meal].map(asIs);
    // You go first, so a meal stays empty until you have picked something for it.
    if (picks[meal].length === 0) return [];
    // Yours keep the sides you chose for them.
    const mine = new Map(picks[meal].map((c) => [keyOf(c), c]));
    return fits
      .cards(getMealCards(db, meal))
      .map((card) => {
        const views = all.map((e) => ({ name: e.name, view: viewOf(e, card, meal) }));
        return {
          ...(mine.get(keyOf(card)) ?? card),
          against: views.filter((v) => v.view === 'not' || v.view === 'cant').map((v) => v.name),
          unsure: views.filter((v) => v.view === null).length,
          eaten: views.some((v) => v.view === 'eats'),
        };
      })
      .filter((c) => c.eaten)
      .map(({ eaten: _, ...card }) => card)
      .sort((a, b) => a.against.length - b.against.length || a.unsure - b.unsure);
  };

  return {
    eaters: all,
    fits,
    isNever: (key) => never.has(key) && !others.some((e) => e.answers.get(key)),
    cards: {
      breakfast: cardsFor('breakfast'),
      lunch: cardsFor('lunch'),
      snack: cardsFor('snack'),
      dinner: cardsFor('dinner'),
    },
    viewOf,
  };
}

// -------------------------------------------------------------- Planning with it

/** What goes into a week by itself. The cook can still swap in anything. */
export function forPlan(table: Table): Picks {
  const { eaters: all, cards, viewOf } = table;
  const fair = (meal: MealType) => {
    const good = cards[meal].filter((card) => {
      const views = all.map((e) => viewOf(e, card, meal));
      const eat = views.filter((v) => v === 'eats').length;
      const dislike = views.filter((v) => v === 'not').length;
      return (
        dislike <= 1 &&
        card.against.length * 2 <= all.length &&
        (views[0] === 'eats' || eat * 2 >= all.length)
      );
    });
    return good.length > 0 ? good : cards[meal];
  };
  return {
    breakfast: fair('breakfast'),
    lunch: fair('lunch'),
    snack: cards.snack,
    dinner: fair('dinner'),
  };
}

export const agreedOn = (cards: readonly Required<PlanCard>[]) =>
  cards.filter((c) => c.against.length === 0 && c.unsure === 0);

/** More people agree on fewer dishes, so more picks are needed to start from. */
export const goalFor = (people: number, meal: MealType) =>
  meal === 'snack' || people < 2 ? PICKS_FOR_A_WEEK : people === 2 ? 10 : people === 3 ? 12 : 15;

export type Turn = { all: MealCard[]; left: MealCard[]; likes: number; hidden: number };

/**
 * The dishes to ask someone about: all of them apart from what they can't have, with
 * those the family already eats first.
 */
export function getTurn(db: SyncDb, table: Table, eater: Eater, meal: TableMeal): Turn {
  const everything = getMealCards(db, meal);
  const eaten = new Map(table.cards[meal].map((c) => [keyOf(c), c]));
  const yours = (card: MealCard) => table.viewOf(table.eaters[0], card, meal) === 'eats';
  const order = (card: MealCard) => (yours(card) ? 0 : eaten.has(keyOf(card)) ? 1 : 2);
  const all = eater.fits
    .cards(everything)
    .sort(
      (a, b) => order(a) - order(b) || mixedOrder(meal + keyOf(a)) - mixedOrder(meal + keyOf(b)),
    );
  const views = all.map((c) => table.viewOf(eater, c, meal));
  return {
    all,
    left: all.filter((_, i) => views[i] === null),
    likes: views.filter((v) => v === 'eats').length,
    hidden: everything.length - all.length,
  };
}

// ----------------------------------------------------------- Notes for the cook

export const joinNames = (names: readonly string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

const eatsOnly: Record<Exclude<Diet, 'nonveg'>, string> = {
  veg: 'only veg',
  egg: 'veg and egg, no meat',
};

/** "Diya is allergic to peanuts", "Anitha eats only veg". */
export function remindersOf({ id, name, avoids, diet }: Eater): string[] {
  const you = id === null;
  const foods = joinNames([...avoids].map((f) => avoidableLabels[f].toLowerCase()));
  return [
    ...(foods ? [you ? `You avoid ${foods}` : `${name} is allergic to ${foods}`] : []),
    ...(diet === 'nonveg' ? [] : [`${name} ${you ? 'eat' : 'eats'} ${eatsOnly[diet]}`]),
  ];
}

/** What everyone thinks of a meal. It reminds, and never says what to cook for whom. */
export type Notes = {
  /** "You, Anitha and Arjun". Null when you eat alone. */
  eats: string | null;
  /** "Diya is allergic to peanuts" */
  allergies: string[];
  /** "Not for Arjun" */
  others: string[];
  /** Some could do with something to go with the rice. */
  notFor: string[];
};

export function getNotes(table: Table, meal: Meal, mealType: MealType): Notes {
  const notes: Notes = { eats: null, allergies: [], others: [], notFor: [] };
  if (table.eaters.length < 2) return notes;
  const [kind, id] = mealKey(meal).split(':') as [CardRef['kind'], string];
  const eat: string[] = [];
  for (const eater of table.eaters) {
    const you = eater.id === null;
    const { name } = eater;
    const foods = eater.fits.foodsIn(meal).filter((f) => eater.avoids.has(f));
    const view = table.viewOf(eater, { kind, id }, mealType);
    if (foods.length > 0) {
      const list = joinNames(foods.map((f) => avoidableLabels[f].toLowerCase()));
      // What you avoid can be for any health issue, not only an allergy.
      notes.allergies.push(you ? `You avoid ${list}` : `${name} is allergic to ${list}`);
    }
    if (view === 'eats' && foods.length === 0) eat.push(name);
    else if (view === 'not') {
      notes.notFor.push(you ? 'you' : name);
    } else if (view === 'cant' && foods.length === 0 && eater.diet !== 'nonveg') {
      notes.others.push(`${name} ${you ? 'eat' : 'eats'} ${eatsOnly[eater.diet]}`);
    }
  }
  // Snacks aren't asked about, so there is nothing to say on who likes them.
  if (isTableMeal(mealType) && eat.length > 0) notes.eats = joinNames(eat);
  if (notes.notFor.length > 0) notes.others.unshift(`Not for ${joinNames(notes.notFor)}`);
  return notes;
}
