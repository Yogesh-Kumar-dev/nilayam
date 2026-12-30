import { useState } from 'react';
import { Text, View } from 'react-native';

import { Pill } from '@/shared/ui/pill';

import type { MealCard } from '../queries';
import { CardPlate } from './meal-row';

const MAX_SIDES = 2;
const MAX_PLATE = 280;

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
        className="flex-1 items-center justify-center"
        onLayout={({ nativeEvent: { layout } }) =>
          setPlateSize(
            Math.max(0, Math.min(layout.width - 80, layout.height - 32, MAX_PLATE)),
          )
        }
      >
        {plateSize > 0 && <CardPlate card={shown} size={plateSize} />}
      </View>
      <View className="px-5 pb-5">
        <Text accessibilityRole="header" className="text-heading font-semibold text-foreground">
          {card.name}
        </Text>
        <Text className="text-body text-muted">
          {card.about}, {card.prepMinutes} min
        </Text>
        {warning && <Text className="text-body text-muted">{warning}</Text>}
        {card.options.length > 0 && (
          <Text className="mb-2 mt-3 text-meta text-muted">
            {card.kind === 'curry' ? 'Have it with' : 'Goes with'}
          </Text>
        )}
        <View className="flex-row flex-wrap gap-x-2 gap-y-2.5">
          {card.kind === 'curry'
            ? baseChoices(card).map(({ label, ids }) => {
                const on = ids.length === selected.length && ids.every((id) => selected.includes(id));
                return (
                  <Pill
                    key={label}
                    label={label}
                    size="small"
                    filled={on}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    onPress={() => onSelect(ids)}
                  />
                );
              })
            : card.options.map((o) => {
                const on = selected.includes(o.id);
                return (
                  <Pill
                    key={o.id}
                    label={o.name}
                    size="small"
                    filled={on}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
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
