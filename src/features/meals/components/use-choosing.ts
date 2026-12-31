import { useState } from 'react';

import { CHAARU, LIKE_CHAARU } from '../constants';
import { mealFromOptions } from '../plan/fill';
import type { MealCard } from '../queries';

const defaultsOf = (card: MealCard) => card.options.filter((o) => o.isDefault).map((o) => o.id);

/**
 * What is chosen with each card of a deck. What goes along with a curry carries on to the
 * next ones. Only chaaru with a runny curry is asked each time.
 */
export function useChoosing(startAlong: () => string[]) {
  const [choices, setChoices] = useState<Record<string, string[]>>({});
  const [along, setAlong] = useState(startAlong);
  const [withChaaru, setWithChaaru] = useState<Record<string, boolean>>({});

  const selectedFor = (c: MealCard) => choices[c.id] ?? defaultsOf(c);
  const alongWith = (c: MealCard) =>
    LIKE_CHAARU.has(c.id)
      ? [...along.filter((id) => id !== CHAARU), ...(withChaaru[c.id] ? [CHAARU] : [])]
      : along;
  const mealOf = (c: MealCard) => mealFromOptions(c, selectedFor(c), alongWith(c));

  return {
    selectedFor,
    mealOf,
    /** For `DeckCard`. */
    choosingFor: (c: MealCard, warning: string | null) => ({
      warning,
      selected: selectedFor(c),
      along: alongWith(c),
      onSelect: (ids: string[]) => setChoices((all) => ({ ...all, [c.id]: ids })),
      onAlong: (id: string) => {
        if (id === CHAARU && LIKE_CHAARU.has(c.id)) {
          setWithChaaru((all) => ({ ...all, [c.id]: !all[c.id] }));
        } else {
          setAlong((now) => (now.includes(id) ? now.filter((x) => x !== id) : [...now, id]));
        }
      },
    }),
  };
}
