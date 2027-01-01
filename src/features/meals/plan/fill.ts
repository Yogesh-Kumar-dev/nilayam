import { isBase, type CardKind, type MealType, type Off } from '../constants';
import type { MealCard } from '../queries';

/** One of the dishes cooked for a meal. */
export type Cooked = { kind: CardKind; id: string };
/**
 * What is on the plate: a dish with sides, or a base with a curry and extras. `more` has
 * what else is cooked, such as a fry besides the pappu. Rice or roti is in there only
 * when a curry was added to a dish.
 */
export type Meal = {
  dishIds: string[];
  mainId: string | null;
  extraIds: string[];
  more?: Cooked[];
};

/** What was decided for a mealtime: a meal, or that nobody is cooking. */
export type Choice = { meal: Meal } | { off: Off };

/**
 * One mealtime on one day. With neither a `meal` nor `off` it isn't decided yet, so it
 * can be filled. `off` is a decision, so it can't.
 */
export type Place = {
  weekday: number;
  slotId: string;
  mealType: MealType;
  meal: Meal | null;
  off?: Off | null;
  /** A dinner nobody chose, so it is what lunch was. It changes when lunch does. */
  sameAsLunch?: boolean;
};

/** Lunch on the same day, if there is one to have again at night. */
export const lunchFor = <T extends Place>(places: readonly T[], place: Place): T | undefined =>
  place.mealType === 'dinner'
    ? places.find((p) => p.mealType === 'lunch' && p.weekday === place.weekday && p.meal)
    : undefined;

/** A pick, with who at home it isn't for and how many haven't said. */
export type PlanCard = MealCard & { against?: readonly string[]; unsure?: number };
export type Picks = Record<MealType, readonly PlanCard[]>;

export const mealKey = (meal: Meal) =>
  meal.mainId ? `curry:${meal.mainId}` : `dish:${meal.dishIds[0]}`;
const cardKey = (card: Cooked) => `${card.kind}:${card.id}`;

/** Every dish of a meal, the first one first. Without rice, roti and sides. */
export const dishesOf = (meal: Meal): Cooked[] => [
  meal.mainId ? { kind: 'curry', id: meal.mainId } : { kind: 'dish', id: meal.dishIds[0] },
  ...(meal.more ?? []).filter((d) => !isBase(d.id)),
];
/** The rice or roti in a meal, wherever it is kept. */
export const basesOf = ({ mainId, dishIds, more = [] }: Meal): string[] =>
  mainId ? dishIds : more.map((d) => d.id).filter(isBase);
const hasDish = (meal: Meal | null, key: string) =>
  meal !== null && dishesOf(meal).some((d) => cardKey(d) === key);

/**
 * A meal from these dishes. The first one leads. A curry that leads needs something to
 * go with, and with a dish leading, rice or roti is there only for a curry.
 */
export function mealOfDishes(
  [first, ...rest]: readonly Cooked[],
  bases: readonly string[],
  extraIds: readonly string[],
): Meal | null {
  if (!first) return null;
  const cooked = new Set([first, ...rest].map((d) => d.id));
  const extras = [...new Set(extraIds)].filter((id) => !cooked.has(id));
  const leads = first.kind === 'curry';
  const beside = rest.some((d) => d.kind === 'curry') && !leads ? bases : [];
  const more = [...rest, ...beside.map((id): Cooked => ({ kind: 'dish', id }))];
  return {
    dishIds: leads ? (bases.length > 0 ? [...bases] : ['rice']) : [first.id],
    mainId: leads ? first.id : null,
    extraIds: extras,
    ...(more.length > 0 && { more }),
  };
}

/** Only the dishes that pass. Null when none do. Without the first, the next one leads. */
export function keepDishes(meal: Meal, keep: (dish: Cooked) => boolean): Meal | null {
  const dishes = dishesOf(meal);
  const kept = dishes.filter(keep);
  return kept.length === dishes.length ? meal : mealOfDishes(kept, basesOf(meal), meal.extraIds);
}

export const sameMeal = (a: Meal | null | undefined, b: Meal | null | undefined) => {
  if (!a || !b) return !a && !b;
  const text = (m: Meal) =>
    JSON.stringify([
      [...m.dishIds].sort(),
      m.mainId,
      [...m.extraIds].sort(),
      (m.more ?? []).map(cardKey).sort(),
    ]);
  return text(a) === text(b);
};

export const sameChoice = (a: Choice | null | undefined, b: Choice | null | undefined) => {
  if (!a || !b) return !a && !b;
  if ('off' in a || 'off' in b) return 'off' in a && 'off' in b && a.off === b.off;
  return sameMeal(a.meal, b.meal);
};

/** Rice, roti or both. The last one stays on, as a curry needs something to go with. */
export const toggleBase = (ids: readonly string[], id: string): string[] => {
  if (!ids.includes(id)) return [...ids, id].sort();
  return ids.length > 1 ? ids.filter((x) => x !== id) : [...ids];
};

/** What goes along with a curry on these bases. Chaaru, for one, only goes with rice. */
export const alongFor = (card: MealCard, baseIds: readonly string[]) =>
  card.along.filter((o) => o.baseIds.some((id) => baseIds.includes(id)));

/**
 * A card with these options chosen: sides for a dish, bases for a curry. A curry can
 * also have something along with it.
 */
export const mealFromOptions = (
  card: MealCard,
  optionIds: readonly string[],
  alongIds: readonly string[] = [],
): Meal =>
  card.kind === 'curry'
    ? {
        dishIds: [...optionIds],
        mainId: card.id,
        extraIds: alongFor(card, optionIds)
          .map((o) => o.id)
          .filter((id) => alongIds.includes(id)),
      }
    : { dishIds: [card.id], mainId: null, extraIds: [...optionIds] };

/**
 * The meal for a pick. A dish that repeats moves on to its next sides, unless
 * it was picked with none. A curry always keeps the base chosen for it.
 */
export function mealFromCard(card: MealCard, repeat = 0): Meal {
  const chosen = card.options.filter((o) => o.isDefault).map((o) => o.id);
  if (card.kind === 'curry') {
    const along = card.along.filter((o) => o.isDefault).map((o) => o.id);
    return mealFromOptions(card, chosen, along);
  }

  const all = [...chosen, ...card.options.filter((o) => !o.isDefault).map((o) => o.id)];
  const extraIds = chosen.map((_, i) => all[(repeat * chosen.length + i) % all.length]);
  return mealFromOptions(card, [...new Set(extraIds)]);
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Chooses a pick for every place not decided yet and returns only those. In order, it
 * avoids eating the same thing twice in a day, prefers what has been used
 * least, then what everyone eats. After those come dishes that aren't for
 * someone, taking turns so it isn't always the same person. Repeats are kept as
 * far apart as they can be. Distance wraps around, because Sunday is followed by
 * the next Monday. Expects places in time order.
 *
 * With `lunchAgain`, dinner is left alone on a day with a lunch, as it is the same.
 */
export function fillPlaces(
  places: readonly Place[],
  picks: Picks,
  random: () => number = Math.random,
  lunchAgain = false,
): (Place & { meal: Meal })[] {
  const result = places.map((p) => ({ ...p }));
  const filled: (Place & { meal: Meal })[] = [];
  const order = {
    breakfast: shuffled(picks.breakfast, random),
    lunch: shuffled(picks.lunch, random),
    snack: shuffled(picks.snack, random),
    dinner: shuffled(picks.dinner, random),
  };

  // How often each person has already been left out this week.
  const againstOf = new Map(
    Object.values(picks).flatMap((cards) =>
      cards.map((c) => [cardKey(c), c.against ?? []] as const),
    ),
  );
  const leftOut = new Map<string, number>();
  const leaveOut = (key: string) =>
    againstOf.get(key)?.forEach((who) => leftOut.set(who, (leftOut.get(who) ?? 0) + 1));
  result.forEach((p) => p.meal && dishesOf(p.meal).forEach((d) => leaveOut(cardKey(d))));

  for (const place of result) {
    if (place.meal || place.off || (lunchAgain && lunchFor(result, place))) continue;
    const sameType = result.filter((p) => p.mealType === place.mealType);
    const here = sameType.indexOf(place);

    const ranked = order[place.mealType].map((card, tie) => {
      const key = cardKey(card);
      const uses = sameType.flatMap((p, i) => (hasDish(p.meal, key) ? [i] : []));
      const gaps = uses.map((i) => {
        const gap = Math.abs(i - here);
        return Math.min(gap, sameType.length - gap);
      });
      const against = card.against ?? [];
      return {
        card,
        tie,
        uses: uses.length,
        anywhere: result.filter((p) => hasDish(p.meal, key)).length,
        against: against.length,
        turns: Math.max(0, ...against.map((who) => leftOut.get(who) ?? 0)),
        unsure: card.unsure ?? 0,
        distance: Math.min(sameType.length, ...gaps),
        today: result.some((p) => p.weekday === place.weekday && hasDish(p.meal, key)),
      };
    });
    ranked.sort(
      (a, b) =>
        Number(a.today) - Number(b.today) ||
        a.uses - b.uses ||
        a.anywhere - b.anywhere ||
        a.against - b.against ||
        a.turns - b.turns ||
        a.unsure - b.unsure ||
        b.distance - a.distance ||
        a.tie - b.tie,
    );

    const best = ranked.at(0);
    if (!best) continue;
    const meal = mealFromCard(best.card, best.uses);
    place.meal = meal;
    leaveOut(cardKey(best.card));
    filled.push({ ...place, meal });
  }
  return filled;
}
