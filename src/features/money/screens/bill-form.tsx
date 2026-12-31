import { Redirect } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useDb } from '@/shared/db/provider';
import { formatDay } from '@/shared/lib/dates';
import { formatRupees, parseRupees, toRupeeText } from '@/shared/lib/money';
import { Button } from '@/shared/ui/button';
import { FormScreen } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';

import { AmountField } from '../components/amount-field';
import { daysOf, getRegular, setAmount, skipDay } from '../regulars';

/** How much a bill that changes was this time. */
export function BillForm({ regular: regularId, day = '' }: { regular?: number; day?: string }) {
  const db = useDb();
  const [found] = useState(() => {
    const regular = regularId === undefined ? undefined : getRegular(db, regularId);
    return regular && /^\d{4}-\d{2}-\d{2}$/.test(day) ? daysOf(regular, day, day)[0] : undefined;
  });
  const [amount, setText] = useState(found && !found.unknown ? toRupeeText(found.amount) : '');
  if (!found) return <Redirect href="/money" />;

  const paise = parseRupees(amount);
  const { regular } = found;
  return (
    <FormScreen
      room="money"
      title={regular.name}
      saveLabel="Save"
      missing={paise === null ? 'Type how much it was.' : null}
      onSave={() => {
        if (paise === null) return;
        setAmount(db, regular.id, day, paise);
        goBack();
      }}
    >
      <AmountField label={`On ${formatDay(day)}`} value={amount} onChange={setText} autoFocus />
      {found.unknown && (
        <Text className="px-1 text-sub text-muted">
          {formatRupees(found.amount)} is kept aside for it until you say.
        </Text>
      )}
      <View className="pt-2">
        <Button
          label="There wasn’t one this time"
          onPress={() => {
            skipDay(db, regular.id, day, true);
            goBack();
          }}
        />
      </View>
    </FormScreen>
  );
}
