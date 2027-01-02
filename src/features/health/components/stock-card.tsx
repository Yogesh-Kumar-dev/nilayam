import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { colors } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/form';
import { Lines, Tile } from '@/shared/ui/tile';

import { useRoom } from '@/shared/theme/room';
import { describeLeft, quietStocks, readAmount, runsOut, setCount, type StockOf } from '../stock';
import { Bottle } from './bottle';

const LOW = 0.08;

/** A medicine to buy, or to count once, above all the others. */
export function StockCard({ item, today }: { item: StockOf; today: string }) {
  const db = useDb();
  const { accent } = useRoom();
  const { medicine, state, lastDay, left } = item;
  const [typed, setTyped] = useState('');
  const counted = readAmount(typed);
  return (
    <Tile color={colors.caution} className="gap-3 p-3.5">
      <View className="flex-row items-center gap-3.5">
        {state === 'low' && <Bottle share={left > 0 ? LOW : 0} height={60} cap={accent} pills />}
        <Lines
          title={medicine.name}
          lines={[
            state === 'low'
              ? left === 0 || !lastDay
                ? 'None left.'
                : `${describeLeft(item)}. It ${runsOut(lastDay, today)}.`
              : `${describeLeft(item)}, going by your guess. Count them once, and I’ll know the day to remind you.`,
          ]}
        />
      </View>
      {state === 'low' ? (
        <View className="flex-row gap-2">
          <Button
            label="I bought more"
            accessibilityLabel={`I bought more ${medicine.name}`}
            size="small"
            main
            className="flex-1"
            onPress={() =>
              router.push({ pathname: '/refill', params: { id: String(medicine.id) } })
            }
          />
          <Button
            label="Not now"
            size="small"
            onPress={() => quietStocks(db, today, medicine.id)}
          />
        </View>
      ) : (
        <View className="flex-row items-stretch gap-2">
          <Field
            label="Left now"
            value={typed}
            onChange={setTyped}
            placeholder="How many you see"
            decimal
            maxLength={8}
            className="flex-1"
          />
          <Button
            label="Save"
            accessibilityLabel={`Save how many ${medicine.name} are left`}
            main
            className="px-6"
            disabled={counted === null}
            onPress={() =>
              counted !== null &&
              setCount(db, medicine.id, { amount: counted, guess: false }, Date.now())
            }
          />
        </View>
      )}
    </Tile>
  );
}
