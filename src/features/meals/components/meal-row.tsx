import { memo, type ReactNode } from 'react';
import { View } from 'react-native';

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
  listBeside([...card.options, ...card.along].filter((o) => o.isDefault));

type Props = {
  card: MealCard;
  detail?: string;
  /** The meals it is for, in a list that mixes them. */
  where?: string;
  action?: ReactNode;
  /** Faded, for one that is turned off. */
  quiet?: boolean;
};

export const MealRow = memo(function MealRow({ card, detail, where, action, quiet }: Props) {
  return (
    <Tile className="flex-row items-center gap-3 py-2 pl-2.5 pr-3.5">
      <View style={{ opacity: quiet ? 0.45 : 1 }}>
        <CardPlate card={card} size={54} />
      </View>
      <Lines
        title={card.name}
        quiet={quiet}
        lines={[card.other, ...(detail ? [detail] : [card.about, describeSelection(card)]), where]}
      />
      {action}
    </Tile>
  );
});
