import { useMemo, useState } from 'react';

import { Button } from '@/shared/ui/button';
import { SearchField } from '@/shared/ui/search-field';
import { Text } from '@/shared/ui/text';

import type { PlanCard } from '../plan/fill';
import { keyOf } from '../preferences';
import { searchDishes } from '../search';
import { MealRow } from './meal-row';

/** More than this is quicker to find with another letter. */
const MOST = 6;

type Props = {
  label: string;
  /** What the button beside each one says. */
  verb: string;
  cards: readonly PlanCard[];
  onChoose: (card: PlanCard) => void;
};

/** Any dish for this meal, picked before or not. */
export function DishSearch({ label, verb, cards, onChoose }: Props) {
  const [query, setQuery] = useState('');
  const listed = useMemo(() => cards.map((card) => ({ card, side: false, where: [] })), [cards]);
  const found = useMemo(() => searchDishes(listed, query), [listed, query]);
  return (
    <>
      <SearchField label={label} value={query} onChange={setQuery} />
      {query.trim() !== '' && (
        <Text accessibilityLiveRegion="polite" className="px-1 text-sub text-muted">
          {found.length === 0
            ? 'No dish found. What nobody eats or your cook doesn’t make is left out.'
            : found.length > MOST
              ? `${found.length} found. Type more to see the rest.`
              : `${found.length} found`}
        </Text>
      )}
      {found.slice(0, MOST).map(({ card }) => (
        <MealRow
          key={keyOf(card)}
          card={card}
          detail={card.about}
          action={
            <Button
              label={verb}
              accessibilityLabel={`${verb} ${card.name}`}
              size="small"
              onPress={() => {
                setQuery('');
                onChoose(card as PlanCard);
              }}
            />
          }
        />
      ))}
    </>
  );
}
