import { Redirect } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { feelDone } from '@/shared/lib/touch';
import { useToday } from '@/shared/lib/use-today';
import { rooms } from '@/shared/theme/colors';
import { Choices, Field, FormScreen, Section } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';

import { Bottle } from '../components/bottle';
import { describeForecast, forecast, getStocks, readAmount, setCount } from '../stock';

/** Adds a new pack to what is left, or puts the number right. */
export function RefillScreen({ id }: { id?: number }) {
  const db = useDb();
  const today = useToday();
  const [item] = useState(() => getStocks(db, today).find((s) => s.medicine.id === id));
  const [left, setLeft] = useState(() => String(item?.left ?? 0));
  const [pick, setPick] = useState<'none' | 'pack' | 'other'>(() =>
    item && item.buyOn <= today ? 'pack' : 'none',
  );
  const [other, setOther] = useState('');
  if (!item) return <Redirect href="/health" />;

  const { medicine, stock } = item;
  const have = readAmount(left);
  const bought = pick === 'none' ? 0 : pick === 'pack' ? stock.pack : readAmount(other);
  const total = Math.round(((have ?? 0) + (bought ?? 0)) * 100) / 100;
  // A number they typed themselves is a count.
  const guess = stock.guess && left === String(item.left);
  const now = { ...stock, amount: total, guess, countedOn: today, countedAt: 1440, quietOn: null };
  const missing =
    have === null
      ? 'Type how many are left.'
      : !bought && pick === 'other'
        ? 'Type how many you bought.'
        : null;
  return (
    <FormScreen
      room="health"
      title={medicine.name}
      saveLabel={bought ? `Add ${bought}` : 'Save'}
      missing={missing}
      onSave={() => {
        setCount(
          db,
          medicine.id,
          { amount: total, guess, ...(pick === 'other' && bought && { pack: bought }) },
          Date.now(),
        );
        feelDone();
        goBack();
      }}
    >
      <View className="items-center gap-1 pb-1">
        <Bottle
          share={total / Math.max(total, stock.pack)}
          height={170}
          cap={rooms.health.accent}
          pills
        />
        <Text className="pt-2 font-display text-name text-foreground">
          {guess ? 'About ' : ''}
          {total} left
        </Text>
        <Text className="text-center text-body text-muted">
          {describeForecast(forecast(medicine, now, [], today), today)}
        </Text>
      </View>
      <Field
        label={stock.guess ? 'Still left. Count them if you can.' : 'Still left'}
        value={left}
        onChange={setLeft}
        placeholder="Such as 2"
        decimal
        maxLength={8}
      />
      <Section label="How many did you buy?">
        <Choices
          label="How many did you buy?"
          options={[
            { value: 'none', label: 'None' },
            { value: 'pack', label: String(stock.pack) },
            { value: 'other', label: 'Other' },
          ]}
          wide
          value={pick}
          onChange={setPick}
        />
        {pick === 'other' && (
          <Field
            label="Bought"
            value={other}
            onChange={setOther}
            placeholder="Such as 30"
            decimal
            maxLength={8}
          />
        )}
      </Section>
    </FormScreen>
  );
}
