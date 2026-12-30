import { useState } from 'react';
import { View } from 'react-native';

import { Chip } from '@/shared/ui/chip';
import { Text } from '@/shared/ui/text';

import type { MealCard } from '../queries';
import { CardPlate } from './meal-row';

const MAX_SIDES = 2;
const MAX_PLATE = 236;

type Props = {
  card: MealCard;
  selected: readonly string[];
  warning: string | null;
  onSelect: (optionIds: string[]) => void;
};

/** What's on a swipe card: the plate, the name, and what goes with it. */
export function DeckCard({ card, selected, warning, onSelect }: Props) {
  // Dishes with many sides leave less room, so the plate fits what remains.
  const [plateSize, setPlateSize] = useState(0);
  const shown = {
    ...card,
    options: card.options.map((o) => ({ ...o, isDefault: selected.includes(o.id) })),
  };

  const toggleSide = (id: string) =>
    onSelect(
      selected.includes(id)
        ? selected.filter((s) => s !== id)
        : [...selected, id].slice(-MAX_SIDES),
    );

  return (
    <View className="flex-1">
      <View
        className="flex-1 items-center justify-center pt-[22px]"
        onLayout={({ nativeEvent: { layout } }) =>
          setPlateSize(
            Math.max(0, Math.min(layout.width - 100, layout.height - 44, MAX_PLATE)),
          )
        }
      >
        {plateSize > 0 && <CardPlate card={shown} size={plateSize} />}
      </View>
      <View className="px-[18px] pb-3">
        <Text accessibilityRole="header" className="font-display text-display text-foreground">
          {card.name}
        </Text>
        <Text className="text-body text-muted">
          {card.about}, {card.prepMinutes} min
        </Text>
        {warning && <Text className="text-sub text-muted">{warning}</Text>}
        <View accessibilityLabel={card.kind === 'curry' ? 'Have it with' : 'Goes with'}
          className="mt-2.5 flex-row flex-wrap gap-2">
          {card.kind === 'curry'
            ? baseChoices(card).map(({ label, ids }) => {
                const on = ids.length === selected.length && ids.every((id) => selected.includes(id));
                return (
                  <Chip
                    key={label}
                    label={label}
                    on={on}
                    role="radio"
                    onPress={() => onSelect(ids)}
                  />
                );
              })
            : card.options.map((o) => {
                const on = selected.includes(o.id);
                return (
                  <Chip
                    key={o.id}
                    label={o.name}
                    on={on}
                    role="checkbox"
                    onPress={() => toggleSide(o.id)}
                  />
                );
              })}
        </View>
      </View>
    </View>
  );
}

const baseChoices = (card: MealCard) => [
  ...card.options.map((o) => ({ label: o.name, ids: [o.id] })),
  ...(card.options.length > 1 ? [{ label: 'Both', ids: card.options.map((o) => o.id) }] : []),
];
