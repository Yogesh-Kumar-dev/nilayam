import { memo } from 'react';
import { Text, View } from 'react-native';

import type { MealCard } from '../queries';
import { Plate } from './plate';

const listNames = (names: string[]) => names.join(', ').toLowerCase();

function describeOptions({ kind, options }: MealCard): string | null {
  if (options.length === 0) return null;
  if (kind === 'curry') {
    const bases = options.filter((o) => o.isDefault).map((o) => o.name);
    return `With ${bases.join(' and ').toLowerCase()}`;
  }
  return `Goes with ${listNames(options.map((o) => o.name))}`;
}

export const MealRow = memo(function MealRow({ card }: { card: MealCard }) {
  const selected = card.options.filter((o) => o.isDefault).map((o) => o.id);
  const options = describeOptions(card);

  return (
    <View className="flex-row gap-3 border-t border-line px-4 py-4">
      {card.kind === 'curry' ? (
        <Plate dishIds={selected} pairingIds={[card.id]} size={52} />
      ) : (
        <Plate dishIds={[card.id]} pairingIds={selected} size={52} />
      )}
      <View className="flex-1">
        <View className="flex-row justify-between gap-2">
          <Text className="shrink text-body font-semibold text-foreground">{card.name}</Text>
          <Text className="text-body text-muted">{card.prepMinutes} min</Text>
        </View>
        <Text className="text-body text-foreground">{card.about}</Text>
        {options && <Text className="mt-1 text-meta text-muted">{options}</Text>}
      </View>
    </View>
  );
});
