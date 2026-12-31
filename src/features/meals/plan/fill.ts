import type { MealType, Off } from '../constants';
import type { MealCard } from '../queries';

/** What is on the plate: a dish with sides, or a base with a curry and extras. */
export type Meal = { dishIds: string[]; mainId: string | null; extraIds: string[] };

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
};
/** A pick, with who at home it isn't for and how many haven't said. */
export type PlanCard = MealCard & { against?: readonly string[]; unsure?: number };
export type Picks = Record<MealType, readonly PlanCard[]>;

export const mealKey = (meal: Meal) =>
  meal.mainId ? `curry:${meal.mainId}` : `dish:${meal.dishIds[0]}`;
const cardKey = (card: MealCard) => `${card.kind}:${card.id}`;

export const sameMeal = (a: Meal | null | undefined, b: Meal | null | undefined) => {
  if (!a || !b) return !a && !b;
  const text = (m: Meal) =>
    JSON.stringify([[...m.dishIds].sort(), m.mainId, [...m.extraIds].sort()]);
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
 */
export function fillPlaces(
  places: readonly Place[],
  picks: Picks,
  random: () => number = Math.random,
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
  result.forEach((p) => p.meal && leaveOut(mealKey(p.meal)));

  for (const place of result) {
    if (place.meal || place.off) continue;
    const sameType = result.filter((p) => p.mealType === place.mealType);
    const here = sameType.indexOf(place);

    const ranked = order[place.mealType].map((card, tie) => {
      const key = cardKey(card);
      const uses = sameType.flatMap((p, i) => (p.meal && mealKey(p.meal) === key ? [i] : []));
      const gaps = uses.map((i) => {
        const gap = Math.abs(i - here);
        return Math.min(gap, sameType.length - gap);
      });
      const against = card.against ?? [];
      return {
        card,
        tie,
        uses: uses.length,
        anywhere: result.filter((p) => p.meal && mealKey(p.meal) === key).length,
        against: against.length,
        turns: Math.max(0, ...against.map((who) => leftOut.get(who) ?? 0)),
        unsure: card.unsure ?? 0,
        distance: Math.min(sameType.length, ...gaps),
        today: result.some(
          (p) => p.weekday === place.weekday && p.meal !== null && mealKey(p.meal) === key,
        ),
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
