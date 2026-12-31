import { memo, type ReactNode } from 'react';

import { Lines, Tile } from '@/shared/ui/tile';

import { listBeside } from '../plan/describe';
import type { MealCard } from '../queries';
import { Plate } from './plate';

/** The card's plate with its selected sides or bases on it. */
export function CardPlate({ card, size }: { card: MealCard; size: number }) {
  const selected = card.options.filter((o) => o.isDefault).map((o) => o.id);
  const along = card.along.filter((o) => o.isDefault).map((o) => o.id);
  return card.kind === 'curry' ? (
    <Plate dishIds={selected} pairingIds={[card.id, ...along]} size={size} />
  ) : (
    <Plate dishIds={[card.id]} pairingIds={selected} size={size} />
  );
}

/** "Rice, chaaru", "Sambar, coconut chutney" or "On its own". */
export const describeSelection = (card: MealCard) =>
  listBeside([...card.options, ...card.along].filter((o) => o.isDefault).map((o) => o.name));

type Props = { card: MealCard; detail?: string; action?: ReactNode };

export const MealRow = memo(function MealRow({ card, detail, action }: Props) {
  return (
    <Tile className="flex-row items-center gap-3 py-2 pl-2.5 pr-3.5">
      <CardPlate card={card} size={54} />
      <Lines
        title={card.name}
        lines={[card.other, ...(detail ? [detail] : [card.about, describeSelection(card)])]}
      />
      {action}
    </Tile>
  );
});
