import { and, eq, isNotNull } from 'drizzle-orm';

import { getAvoidedFoods } from '@/features/health/issues';
import type { Gender } from '@/features/family/kin';
import { contacts } from '@/features/household/schema';
import type { SyncDb } from '@/shared/db/types';

import {
  ALONG,
  LATER_DAYS,
  MEAL_TYPES,
  type Diet,
  type MealType,
  type NeverReason,
} from './constants';
import { dishesOf, mealFromCard, type Meal, type PlanCard, type Picks } from './plan/fill';
import {
  getNeverKeys,
  getPicks,
  keyOf,
  mixedOrder,
  PICKS_FOR_A_WEEK,
  type CardRef,
} from './preferences';
import { getNotCooked, readCards, type CardReader, type MealCard } from './queries';
import { eaterAllergens, eaterAnswers, eaters, eaterSides } from './schema';
import { getSuitability, suiting } from './suitability';
import { getTiffinAtNight, getTiffins } from './tiffin';

/** Asked of each person. Snacks stay yours to choose. */
export const TABLE_MEALS = ['breakfast', 'lunch', 'dinner'] as const satisfies readonly MealType[];
export type TableMeal = (typeof TABLE_MEALS)[number];
export const isTableMeal = (meal: string): meal is TableMeal =>
  (TABLE_MEALS as readonly string[]).includes(meal);

const YOU = 'You';

// ------------------------------------------------------------------ Who eats

export type EaterInput = {
  atHome: boolean;
  visits: boolean;
  away: boolean;
  tiffinAtNight: boolean;
  diet: Diet;
  /** As typed. */
  allergens: string[];
};

export function getEater(db: SyncDb, contactId: number): EaterInput | undefined {
  const row = db.select().from(eaters).where(eq(eaters.contactId, contactId)).get();
  if (!row) return undefined;
  const allergens = db
    .select()
    .from(eaterAllergens)
    .where(eq(eaterAllergens.contactId, contactId))
    .all()
    .map((r) => r.allergen);
  const { atHome, visits, away, tiffinAtNight, diet } = row;
  return { atHome, visits, away, tiffinAtNight, diet, allergens };
}

export function saveEater(db: SyncDb, contactId: number, { allergens, ...values }: EaterInput) {
  db.transaction((tx) => {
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

export type Visitor = { id: number; name: string; gender: Gender; home: boolean };

/** Those who stay elsewhere and can be home on any day. */
export const getVisitors = (db: SyncDb): Visitor[] =>
  db
    .select({
      id: contacts.id,
      name: contacts.name,
      gender: contacts.gender,
      away: eaters.away,
    })
    .from(eaters)
    .innerJoin(contacts, eq(contacts.id, eaters.contactId))
    .where(and(eq(eaters.atHome, true), eq(eaters.visits, true), eq(contacts.passed, false)))
    .orderBy(contacts.name)
    .all()
    .map(({ away, ...who }) => ({ ...who, home: !away }));

/** They came home, or left again. */
export const setHome = (db: SyncDb, contactId: number, home: boolean) =>
  db.update(eaters).set({ away: !home }).where(eq(eaters.contactId, contactId)).run();

/** Someone's own answer about a dish, with what they have with it. Null forgets it. */
export function saveAnswer(
  db: SyncDb,
  contactId: number,
  ref: CardRef,
  eats: boolean | null,
  { sides = [], reason = null }: { sides?: readonly string[]; reason?: NeverReason | null } = {},
) {
  const { kind, id: itemId } = ref;
  db.transaction((tx) => {
    // Takes what they had with it along.
    tx.delete(eaterAnswers).where(answerOf(contactId, ref)).run();
    if (eats === null) return;
    const updatedAt = Math.floor(Date.now() / 1000);
    tx.insert(eaterAnswers)
      .values({ contactId, kind, itemId, eats, reason: eats ? null : reason, updatedAt })
      .run();
    if (!eats || sides.length === 0) return;
    tx.insert(eaterSides)
      .values([...new Set(sides)].map((sideId) => ({ contactId, kind, itemId, sideId })))
      .run();
  });
}

const answerOf = (contactId: number, { kind, id }: CardRef) =>
  and(
    eq(eaterAnswers.contactId, contactId),
    eq(eaterAnswers.kind, kind),
    eq(eaterAnswers.itemId, id),
  );

export function setAnswerReason(db: SyncDb, contactId: number, ref: CardRef, reason: NeverReason) {
  db.update(eaterAnswers)
    .set({ reason })
    .where(and(answerOf(contactId, ref), eq(eaterAnswers.eats, false)))
    .run();
}

/**
 * Changes one answer from a list. Going back to what they said `before` brings back its
 * sides or its reason. Otherwise they have it the way the card starts.
 */
export function changeAnswer(
  db: SyncDb,
  contactId: number,
  card: MealCard,
  eats: boolean,
  before?: Answer,
) {
  if (before?.eats === eats) {
    saveAnswer(db, contactId, card, eats, { sides: [...before.sides], reason: before.reason });
    return;
  }
  const { dishIds, extraIds } = mealFromCard(card);
  const sides = card.kind === 'curry' ? [...dishIds, ...extraIds] : extraIds;
  saveAnswer(db, contactId, card, eats, { sides });
}

// ----------------------------------------------------------------- The table

type Person = typeof contacts.$inferSelect;
export type Answer = {
  eats: boolean;
  reason: NeverReason | null;
  sides: ReadonlySet<string>;
  updatedAt: number;
};

export type Eater = {
  /** Null for you. */
  id: number | null;
  name: string;
  person: Person | undefined;
  diet: Diet;
  /** Stays elsewhere, so what is changed for them is only for that week. */
  visits: boolean;
  /** Has breakfast dishes for dinner. */
  tiffinAtNight: boolean;
  /** What they can't have, as someone typed it. Said to the cook, and never matched to dishes. */
  avoids: readonly string[];
  answers: ReadonlyMap<string, Answer>;
  fits: ReturnType<typeof getSuitability>;
};

/**
 * `cant`: outside what they eat. `tiffin`: they have a tiffin instead.
 * `null`: they haven't said.
 */
export type View = 'eats' | 'not' | 'cant' | 'tiffin' | null;

export type Table = {
  /** Every dish for a meal, whoever eats it. */
  everyCard: CardReader;
  /** You first, then whoever lives here and isn't away. */
  eaters: Eater[];
  /** Lets through what suits at least one person. */
  fits: ReturnType<typeof suiting>;
  /** Whether you swiped it away and nobody else eats it. */
  isNever: (key: string) => boolean;
  /** Your own likes. */
  picks: Record<MealType, MealCard[]>;
  /** What someone at home eats at a meal, with who it isn't for. */
  cards: Record<MealType, Required<PlanCard>[]>;
  viewOf: (eater: Eater, card: CardRef, meal: MealType) => View;
  /** Breakfast dishes that could be a dinner, as someone at home eats them. */
  tiffins: Required<PlanCard>[];
  /** Everyone has those for dinner, so dinner is planned from them alone. */
  allTiffin: boolean;
};

/** Everyone who eats at home, with what they have said about the dishes. */
export function getTable(db: SyncDb, diet: Diet): Table {
  const cards = readCards(db);
  const people = db.select().from(contacts).where(isNotNull(contacts.family)).all();
  const rows = db.select().from(eaters).all();
  const allergens = db.select().from(eaterAllergens).all();
  const sides = new Map<string, Set<string>>();
  const off = getNotCooked(db);
  for (const x of db.select().from(eaterSides).all()) {
    if (off.has(x.sideId)) continue;
    const key = `${x.contactId}:${x.kind}:${x.itemId}`;
    const known = sides.get(key);
    if (known) known.add(x.sideId);
    else sides.set(key, new Set([x.sideId]));
  }
  const now = Date.now() / 1000;
  // One kept for later is asked about again once its time is up.
  const answers = db
    .select()
    .from(eaterAnswers)
    .all()
    .filter((a) => a.reason !== 'later' || a.updatedAt + LATER_DAYS * 86_400 > now);

  const others = people.flatMap((person): Eater[] => {
    const row = rows.find((r) => r.contactId === person.id);
    if (!row?.atHome || row.away || person.passed || person.family === 'you') return [];
    const avoids = allergens.filter((a) => a.contactId === person.id).map((a) => a.allergen);
    return [
      {
        id: person.id,
        name: person.name,
        person,
        diet: row.diet,
        visits: row.visits,
        tiffinAtNight: row.tiffinAtNight,
        avoids,
        answers: new Map(
          answers
            .filter((a) => a.contactId === person.id)
            .map(({ kind, itemId, eats, reason, updatedAt }) => [
              keyOf({ kind, id: itemId }),
              {
                eats,
                reason,
                updatedAt,
                sides: sides.get(`${person.id}:${kind}:${itemId}`) ?? new Set(),
              },
            ]),
        ),
        fits: getSuitability(db, row.diet),
      },
    ];
  });

  const me: Eater = {
    id: null,
    name: YOU,
    person: people.find((p) => p.family === 'you'),
    diet,
    visits: false,
    tiffinAtNight: getTiffinAtNight(db),
    avoids: getAvoidedFoods(db),
    answers: new Map(),
    fits: getSuitability(db, diet),
  };
  const all = [me, ...others];
  const picks = getPicks(db, diet, cards);
  const never = getNeverKeys(db);
  const liked = Object.fromEntries(
    MEAL_TYPES.map((meal) => [meal, new Set(picks[meal].map(keyOf))]),
  ) as Record<MealType, Set<string>>;
  const fits = suiting((kind, id) => all.some((e) => e.fits.allows(kind, id)));

  const tiffinCards = getTiffins(db, cards);
  const tiffinKeys = new Set(tiffinCards.map(keyOf));
  const allTiffin = all.every((e) => e.tiffinAtNight);

  const viewOf = (eater: Eater, card: CardRef, meal: MealType): View => {
    if (meal === 'dinner' && eater.tiffinAtNight && !tiffinKeys.has(keyOf(card))) return 'tiffin';
    if (!eater.fits.allows(card.kind === 'curry' ? 'pairing' : 'dish', card.id)) return 'cant';
    const key = keyOf(card);
    const tiffin = tiffinKeys.has(key);
    if (eater.id !== null) {
      const answer = eater.answers.get(key);
      return answer ? (answer.eats ? 'eats' : 'not') : null;
    }
    // Upma for dinner is as welcome as it is for breakfast.
    const likes = liked[meal === 'dinner' && tiffin ? 'breakfast' : meal];
    return never.has(key) ? 'not' : likes.has(key) ? 'eats' : null;
  };

  const cardsFor = (meal: MealType): Required<PlanCard>[] => {
    const asIs = (c: MealCard) => ({ ...c, against: [], unsure: 0 });
    if (others.length === 0 || !isTableMeal(meal)) return picks[meal].map(asIs);
    // One that isn't yours comes the way the first of them has it.
    const asTheyHaveIt = (card: MealCard) => {
      const chosen = others
        .map((e) => e.answers.get(keyOf(card)))
        .find((a) => a?.eats && a.sides.size > 0);
      return chosen ? withSides(card, chosen.sides) : card;
    };
    // You go first, so a meal stays empty until you have picked something for it. Not
    // when you have a tiffin and the others don't: then it is up to them.
    const theirs = meal === 'dinner' && me.tiffinAtNight && !allTiffin;
    if (picks[meal].length === 0 && !theirs) return [];
    // Yours keep the sides you chose for them.
    const mine = new Map(picks[meal].map((c) => [keyOf(c), c]));
    return fits
      .cards(meal === 'dinner' && allTiffin ? tiffinCards : cards(meal))
      .map((card) => {
        const views = all
          .map((e) => ({ name: e.name, view: viewOf(e, card, meal) }))
          .filter((v) => v.view !== 'tiffin');
        return {
          ...(mine.get(keyOf(card)) ?? asTheyHaveIt(card)),
          against: views.filter((v) => v.view === 'not' || v.view === 'cant').map((v) => v.name),
          unsure: views.filter((v) => v.view === null).length,
          eaten: views.some((v) => v.view === 'eats'),
        };
      })
      .filter((c) => c.eaten)
      .map(({ eaten: _, ...card }) => card)
      .sort((a, b) => a.against.length - b.against.length || a.unsure - b.unsure);
  };

  const breakfast = cardsFor('breakfast');
  return {
    everyCard: cards,
    picks,
    eaters: all,
    allTiffin,
    tiffins: breakfast.filter((c) => tiffinKeys.has(keyOf(c))),
    fits,
    isNever: (key) => never.has(key) && !others.some((e) => e.answers.get(key)?.eats),
    cards: {
      breakfast,
      lunch: cardsFor('lunch'),
      snack: cardsFor('snack'),
      dinner: cardsFor('dinner'),
    },
    viewOf,
  };
}

// -------------------------------------------------------------- Planning with it

/** What to choose from at a meal. Any lunch can be a dinner too, after the dinners you picked. */
export function choicesAt({ cards, allTiffin }: Table): Table['cards'] {
  if (allTiffin) return cards;
  const dinners = new Set(cards.dinner.map(keyOf));
  return { ...cards, dinner: [...cards.dinner, ...cards.lunch.filter((c) => !dinners.has(keyOf(c)))] };
}

/** What goes into a week by itself. The cook can still swap in anything. */
export function forPlan(table: Table): Picks {
  const { eaters: all, cards, viewOf } = table;
  const fair = (meal: MealType) => {
    const good = cards[meal].filter((card) => {
      const you = viewOf(all[0], card, meal);
      const views = all.map((e) => viewOf(e, card, meal)).filter((v) => v !== 'tiffin');
      const eat = views.filter((v) => v === 'eats').length;
      const dislike = views.filter((v) => v === 'not').length;
      return (
        dislike <= 1 &&
        card.against.length * 2 <= views.length &&
        (you === 'eats' || eat * 2 >= views.length)
      );
    });
    return good.length > 0 ? good : cards[meal];
  };
  return {
    breakfast: fair('breakfast'),
    lunch: fair('lunch'),
    snack: cards.snack,
    // Without dinners of their own, a day without lunch has one of the lunches.
    dinner: fair(cards.dinner.length > 0 || table.allTiffin ? 'dinner' : 'lunch'),
  };
}

export const agreedOn = (cards: readonly Required<PlanCard>[]) =>
  cards.filter((c) => c.against.length === 0 && c.unsure === 0);

/** More people agree on fewer dishes, so more picks are needed to start from. */
export const goalFor = (people: number, meal: MealType) =>
  meal === 'snack' || people < 2 ? PICKS_FOR_A_WEEK : people === 2 ? 10 : people === 3 ? 12 : 15;

/** The card with these sides and bases chosen. A curry keeps its own bases if none are. */
export function withSides(card: MealCard, sides: ReadonlySet<string>): MealCard {
  const choose = <T extends { id: string; isDefault: boolean }>(options: T[]) =>
    options.map((o) => ({ ...o, isDefault: sides.has(o.id) }));
  const known = card.kind === 'dish' || card.options.some((o) => sides.has(o.id));
  return {
    ...card,
    options: known ? choose(card.options) : card.options,
    along: choose(card.along),
  };
}

export type Turn = { all: MealCard[]; left: MealCard[]; likes: number; hidden: number };

/**
 * The dishes to ask someone about: all of them apart from what they can't have, with
 * those the family already eats first. Each starts with the sides they chose before, or
 * else with yours.
 */
export function getTurn(db: SyncDb, table: Table, eater: Eater, meal: TableMeal): Turn {
  const everything =
    meal === 'dinner' && eater.tiffinAtNight
      ? getTiffins(db, table.everyCard)
      : table.everyCard(meal);
  const eaten = new Map([...table.tiffins, ...table.cards[meal]].map((c) => [keyOf(c), c]));
  const yours = (card: MealCard) => table.viewOf(table.eaters[0], card, meal) === 'eats';
  const order = (card: MealCard) => (yours(card) ? 0 : eaten.has(keyOf(card)) ? 1 : 2);
  const all = eater.fits
    .cards(
      everything.map((card) => {
        const before = eater.answers.get(keyOf(card));
        if (before?.eats && before.sides.size > 0) return withSides(card, before.sides);
        return (yours(card) && eaten.get(keyOf(card))) || card;
      }),
    )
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

/** What you avoid can be for any health issue, so it isn't called an allergy. */
function avoidLine({ id, name, avoids }: Pick<Eater, 'id' | 'name' | 'avoids'>): string | null {
  if (avoids.length === 0) return null;
  const foods = joinNames(avoids.map((f) => f.toLowerCase()));
  return id === null ? `You avoid ${foods}` : `${name} is allergic to ${foods}`;
}
/** For everyone at home, whatever is being cooked. */
export const avoidLines = ({ eaters: all }: Table) => all.flatMap((e) => avoidLine(e) ?? []);

/** "Diya is allergic to peanuts", "Anitha eats only veg". */
export function remindersOf({ id, name, avoids, diet }: Eater): string[] {
  const you = id === null;
  const line = avoidLine({ id, name, avoids });
  return [
    ...(line ? [line] : []),
    ...(diet === 'nonveg' ? [] : [`${name} ${you ? 'eat' : 'eats'} ${eatsOnly[diet]}`]),
  ];
}

/** What they had along with the last curry they said yes to, so the next starts the same. */
export function lastAlongOf(eater: Eater): string[] {
  const last = [...eater.answers]
    .filter(([key, a]) => key.startsWith('curry:') && a.eats && a.sides.size > 0)
    .sort(([, a], [, b]) => b.updatedAt - a.updatedAt)
    .at(0);
  return last ? ALONG.filter((id) => last[1].sides.has(id)) : [];
}

/** Lunch is often had again at night, so one you like for lunch counts for dinner too. */
export const viewAt = (table: Table, eater: Eater, card: CardRef, meal: MealType): View =>
  table.viewOf(eater, card, meal) ?? (meal === 'dinner' ? table.viewOf(eater, card, 'lunch') : null);

/** What everyone thinks of a meal. It reminds, and never says what to cook for whom. */
export type Notes = {
  /** "You, Anitha and Arjun". Null when you eat alone. */
  eats: string | null;
  /** "Diya is allergic to this dish", when that is why she said no to it. */
  allergies: string[];
  /** "Not for Arjun" */
  others: string[];
  /** Some could do with something to go with the rice. */
  notFor: string[];
};

export function getNotes(table: Table, meal: Meal, mealType: MealType): Notes {
  const notes: Notes = { eats: null, allergies: [], others: [], notFor: [] };
  if (table.eaters.length < 2) return notes;
  const dishes = dishesOf(meal);
  const several = dishes.length > 1;
  const nameOf = (dish: CardRef) =>
    [mealType, ...TABLE_MEALS]
      .flatMap((m) => table.everyCard(m).find((c) => keyOf(c) === keyOf(dish)) ?? [])
      .at(0)
      ?.name.toLowerCase() ?? 'another dish';
  const eat: string[] = [];
  for (const eater of table.eaters) {
    const you = eater.id === null;
    const { name } = eater;
    const views = dishes.map((dish) => ({ dish, view: viewAt(table, eater, dish, mealType) }));
    if (views.every((v) => v.view === 'tiffin')) {
      notes.others.push(`${name} ${you ? 'have' : 'has'} tiffin`);
      continue;
    }
    const eats = views.filter((v) => v.view === 'eats').map((v) => v.dish);
    const not = views.filter((v) => v.view === 'not' || v.view === 'cant');
    const allergic = not.filter(
      (v) => v.view === 'not' && eater.answers.get(keyOf(v.dish))?.reason === 'allergy',
    );
    allergic.forEach((v) =>
      notes.allergies.push(
        `${name} is allergic to ${several ? nameOf(v.dish) : 'this dish'}`,
      ),
    );
    if (not.length === 0) {
      if (eats.length > 0) eat.push(name);
    } else if (not.length < dishes.length) {
      // Something else is cooked, so it only says which.
      notes.others.push(
        eats.length > 0
          ? `${name}: only ${joinNames(eats.map(nameOf))}`
          : `${name}: no ${joinNames(not.map((v) => nameOf(v.dish)))}`,
      );
    } else if (not.every((v) => v.view === 'cant')) {
      if (eater.diet !== 'nonveg')
        notes.others.push(`${name} ${you ? 'eat' : 'eats'} ${eatsOnly[eater.diet]}`);
    } else if (allergic.length < not.length) notes.notFor.push(you ? 'you' : name);
  }
  // Snacks aren't asked about, so there is nothing to say on who likes them.
  if (isTableMeal(mealType) && eat.length > 0) notes.eats = joinNames(eat);
  if (notes.notFor.length > 0) notes.others.unshift(`Not for ${joinNames(notes.notFor)}`);
  return notes;
}
