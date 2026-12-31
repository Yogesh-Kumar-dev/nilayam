import { useState } from 'react';
import { View } from 'react-native';

import { Chip } from '@/shared/ui/chip';
import { Text } from '@/shared/ui/text';

import { alongFor, toggleBase } from '../plan/fill';
import type { MealCard } from '../queries';
import { CardPlate } from './meal-row';

const MAX_PLATE = 236;

type Choosing = {
  selected: readonly string[];
  /** For a curry: what is chosen to go along with it. */
  along: readonly string[];
  warning: string | null;
  onSelect: (optionIds: string[]) => void;
  onAlong: (id: string) => void;
};
type Props = { card: MealCard; choosing?: Choosing };

/**
 * What's on a swipe card: the plate and the name. While `choosing`, also what goes
 * with it.
 */
export function DeckCard({ card, choosing }: Props) {
  // Dishes with many sides leave less room, so the plate fits what remains.
  const [plateSize, setPlateSize] = useState(0);
  const shown = choosing ? withChosen(card, choosing) : card;

  return (
    <View className="flex-1">
      <View
        className="flex-1 items-center justify-center pt-[22px]"
        onLayout={({ nativeEvent: { layout } }) =>
          setPlateSize(Math.max(0, Math.min(layout.width - 100, layout.height - 44, MAX_PLATE)))
        }
      >
        {plateSize > 0 && <CardPlate card={shown} size={plateSize} />}
      </View>
      <View className="px-[18px] pb-3">
        <Text accessibilityRole="header" className="font-display text-display text-foreground">
          {card.name}
        </Text>
        {card.other !== '' && (
          <Text className="font-semibold text-title text-foreground">{card.other}</Text>
        )}
        <Text className="text-body text-muted">{card.about}</Text>
        {choosing && <Sides card={shown} {...choosing} />}
      </View>
    </View>
  );
}

const withChosen = (card: MealCard, { selected, along }: Choosing): MealCard => ({
  ...card,
  options: card.options.map((o) => ({ ...o, isDefault: selected.includes(o.id) })),
  along: alongFor(card, selected).map((o) => ({ ...o, isDefault: along.includes(o.id) })),
});

function Sides({ card, selected, warning, onSelect, onAlong }: Choosing & { card: MealCard }) {
  const toggleSide = (id: string) =>
    onSelect(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);
  return (
    <>
      {warning && <Text className="text-sub text-muted">{warning}</Text>}
      <View
        accessibilityLabel={card.kind === 'curry' ? 'Have it with' : 'Goes with'}
        className="mt-2.5 flex-row flex-wrap gap-2"
      >
        {card.kind === 'curry'
          ? card.options.map((o) => (
              <Chip
                key={o.id}
                label={o.name}
                under={o.other}
                on={selected.includes(o.id)}
                role="checkbox"
                onPress={() => onSelect(toggleBase(selected, o.id))}
              />
            ))
          : card.options.map((o) => {
              const on = selected.includes(o.id);
              return (
                <Chip
                  key={o.id}
                  label={o.name}
                  under={o.other}
                  on={on}
                  role="checkbox"
                  onPress={() => toggleSide(o.id)}
                />
              );
            })}
      </View>
      {card.along.length > 0 && (
        <View
          accessibilityLabel="Along with it"
          className="mt-2 flex-row flex-wrap items-center gap-2"
        >
          <Text className="pr-1 text-body text-muted">Along with</Text>
          {card.along.map((o) => (
            <Chip
              key={o.id}
              label={o.name}
              under={o.other}
              on={o.isDefault}
              role="checkbox"
              onPress={() => onAlong(o.id)}
            />
          ))}
        </View>
      )}
    </>
  );
}
