import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useQuery } from '@/shared/db/use-query';
import { dayKey } from '@/shared/lib/dates';
import { formatRupees } from '@/shared/lib/money';
import { colors, rooms } from '@/shared/theme/colors';
import { Section } from '@/shared/ui/form';
import { Text } from '@/shared/ui/text';

import type { Envelope } from '../envelopes';
import { getSummary } from '../money';

type Props = {
  envelopes: readonly Envelope[];
  /** Left for everyday, or null without a budget. */
  everyday: number | null;
  amount: number | null;
  value: number | null;
  onChange: (id: number | null) => void;
};

/** Everyday money, or what was kept aside. Only there while something is. */
export function TakeFrom({ envelopes, everyday, amount, value, onChange }: Props) {
  if (envelopes.length === 0) return null;
  const from = envelopes.find((e) => e.id === value);
  const more = from ? (amount ?? 0) - from.left : 0;
  const options = [
    { id: null, name: 'Everyday', left: everyday },
    ...envelopes.map((e) => ({ id: e.id, name: e.name, left: e.left })),
  ];
  return (
    <Section label="Take it from">
      <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
        {options.map(({ id, name, left }) => {
          const on = id === value;
          const words =
            left === null
              ? null
              : left < 0
                ? `${formatRupees(-left)} over`
                : `${formatRupees(left)} left`;
          return (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityLabel={[name, words].filter(Boolean).join(', ')}
              accessibilityState={{ checked: on }}
              onPress={() => onChange(id)}
              style={{
                flexBasis: '46%',
                borderColor: on ? colors.foreground : 'transparent',
                backgroundColor: !on
                  ? rooms.money.tint
                  : id === null
                    ? rooms.money.walls[2]
                    : colors.lit,
              }}
              className="min-h-[66px] grow justify-center rounded-[18px] border-2 px-3.5 py-2 active:opacity-70"
            >
              <Text className="font-semibold text-title text-foreground">{name}</Text>
              {words && <Text className="text-sub text-foreground">{words}</Text>}
            </Pressable>
          );
        })}
      </View>
      {from && more > 0 && (
        <Text accessibilityLiveRegion="polite" className="px-1 text-sub text-muted">
          {from.name} will be used up, and {formatRupees(more)} comes from everyday money.
        </Text>
      )}
    </Section>
  );
}

/**
 * For spending written down today from outside Money. Starts at the envelope of the same
 * name, so a note for a festival is paid from what was kept aside for it.
 */
export function useTakeFrom(name = '') {
  const { envelopes, everyday } = useQuery((d) => {
    const { envelopes: all, budget, left } = getSummary(d, dayKey(new Date()));
    return { envelopes: all.filter((e) => !e.closed), everyday: budget === null ? null : left };
  });
  const same = envelopes.find((e) => e.name.toLowerCase() === name.trim().toLowerCase());
  const [chosen, setChosen] = useState<number | null | undefined>(undefined);
  const value = chosen === undefined ? (same?.id ?? null) : chosen;
  return { envelopes, everyday, value, onChange: setChosen };
}
