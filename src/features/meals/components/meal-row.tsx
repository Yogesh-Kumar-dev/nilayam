import { memo, type ReactNode } from 'react';
import { Text, View } from 'react-native';

import type { MealCard } from '../queries';
import { Plate } from './plate';

/** The card's plate with its selected sides or bases on it. */
export function CardPlate({ card, size }: { card: MealCard; size: number }) {
  const selected = card.options.filter((o) => o.isDefault).map((o) => o.id);
  return card.kind === 'curry' ? (
    <Plate dishIds={selected} pairingIds={[card.id]} size={size} />
  ) : (
    <Plate dishIds={[card.id]} pairingIds={selected} size={size} />
  );
}

/** "With rice and roti", "With sambar, coconut chutney" or "On its own". */
export function describeSelection(card: MealCard): string {
  const names = card.options.filter((o) => o.isDefault).map((o) => o.name.toLowerCase());
  if (names.length === 0) return 'On its own';
  return `With ${names.join(card.kind === 'curry' ? ' and ' : ', ')}`;
}

type Props = { card: MealCard; detail?: string; action?: ReactNode };

export const MealRow = memo(function MealRow({ card, detail, action }: Props) {
  return (
    <View className="flex-row items-center gap-3 border-t border-line px-4 py-4">
      <CardPlate card={card} size={52} />
      <View className="flex-1">
        <Text className="text-body font-semibold text-foreground">{card.name}</Text>
        <Text className="text-body text-foreground">{detail ?? card.about}</Text>
        {!detail && <Text className="text-meta text-muted">{describeSelection(card)}</Text>}
      </View>
      {action ?? <Text className="self-start text-body text-muted">{card.prepMinutes} min</Text>}
    </View>
  );
});
