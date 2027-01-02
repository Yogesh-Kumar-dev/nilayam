import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useQuietColor, useRoom } from '@/shared/theme/room';
import { colors } from '@/shared/theme/colors';
import { Choices, Field, Section } from '@/shared/ui/form';
import { Text } from '@/shared/ui/text';
import { LinkRow } from '@/shared/ui/tile';

import type { Medicine } from '../medicines';
import {
  DAYS_BEFORE,
  describeForecast,
  describeLeft,
  forecast,
  LEVELS,
  readDose,
  type StockOf,
} from '../stock';
import { readDraft, type StockDraft } from '../stock-draft';
import { Bottle } from './bottle';

type Props = {
  draft: StockDraft;
  onChange: (next: StockDraft) => void;
  /** As it is in the form now. */
  medicine: Medicine;
  saved?: StockOf;
  today: string;
};

/** Asked only for a medicine that goes on, because a short course ends by itself. */
export function StockFields({ draft, onChange, medicine, saved, today }: Props) {
  const { accent } = useRoom();
  const quiet = useQuietColor();
  const { kind, pack, each, share, daysBefore } = draft;
  const change = (next: Partial<StockDraft>) => onChange({ ...draft, ...next });
  const { stock } = readDraft(draft, medicine.dose);
  const counting = kind !== null && kind !== 'off';

  const result = (() => {
    if (!stock || stock === 'off') return null;
    if ('keep' in stock) {
      if (!saved) return null;
      // From what is left, with what the form says now.
      const now = {
        ...saved.stock,
        ...stock,
        amount: saved.left,
        countedOn: today,
        countedAt: 1440,
      };
      return describeForecast(forecast(medicine, now, [], today), today);
    }
    const now = {
      ...stock,
      medicineId: medicine.id,
      countedOn: today,
      countedAt: 1440,
      quietOn: null,
    };
    const ahead = describeForecast(forecast(medicine, now, [], today), today);
    return stock.guess ? `About ${stock.amount} left. ${ahead}` : ahead;
  })();

  return (
    <Section
      label="Remind you to buy more?"
      hint={saved ? describeLeft(saved) : 'Tell me about the pack you’re using now.'}
    >
      <Choices
        label="Remind you to buy more?"
        options={
          saved
            ? [
                { value: 'keep', label: 'Yes' },
                { value: 'off', label: 'No' },
              ]
            : [
                { value: 'new', label: 'Just bought' },
                { value: 'open', label: 'Already open' },
                { value: 'off', label: 'Not now' },
              ]
        }
        wide
        compact
        value={kind}
        onChange={(next) => change({ kind: next })}
      />
      {kind === 'off' && !saved && (
        <Text className="text-sub text-muted">
          That’s fine. When you buy the next pack, open this medicine and choose “Just bought”.
        </Text>
      )}
      {counting && (
        <>
          <View className="flex-row gap-2">
            {kind !== 'keep' && (
              <Field
                label={kind === 'open' && share === 0 ? 'Left now' : 'In a full pack'}
                value={pack}
                onChange={(next) => change({ pack: next })}
                placeholder="Such as 120"
                decimal
                maxLength={8}
                className="flex-1"
              />
            )}
            <Field
              label="Used each time"
              value={each ?? readDose(medicine.dose)}
              onChange={(next) => change({ each: next })}
              placeholder="Such as 1"
              decimal
              maxLength={8}
              className="flex-1"
            />
          </View>
          {kind === 'open' && (
            <>
              <Text className="font-semibold text-body text-foreground">
                About how much is left?
              </Text>
              <View accessibilityRole="radiogroup" className="flex-row gap-2">
                {[...LEVELS, { share: 0, label: 'I counted' }].map((level) => {
                  const on = level.share === share;
                  return (
                    <Pressable
                      key={level.label}
                      accessibilityRole="radio"
                      accessibilityLabel={level.label}
                      accessibilityState={{ checked: on }}
                      onPress={() => change({ share: level.share })}
                      style={{ backgroundColor: on ? accent : quiet }}
                      className="flex-1 items-center gap-1 rounded-[13px] px-0.5 py-2 active:opacity-70"
                    >
                      <Bottle share={level.share || null} height={44} cap={colors.background} />
                      <Text
                        className={`text-center text-meta text-foreground ${on ? 'font-semibold' : 'font-medium'}`}
                      >
                        {level.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
          <Text className="font-semibold text-body text-foreground">How early?</Text>
          <Choices
            label="How early?"
            options={DAYS_BEFORE.map((n) => ({ value: String(n), label: `${n} days before` }))}
            wide
            compact
            value={String(daysBefore)}
            onChange={(n) => change({ daysBefore: Number(n) })}
          />
          {result && medicine.times.length > 0 && (
            <View className="rounded-2xl bg-lamplight px-3.5 py-3">
              <Text className="font-semibold text-body text-foreground">{result}</Text>
            </View>
          )}
          {saved && (
            <LinkRow
              label="I bought more, or the number is wrong"
              onPress={() =>
                router.push({ pathname: '/refill', params: { id: String(medicine.id) } })
              }
            />
          )}
        </>
      )}
    </Section>
  );
}
