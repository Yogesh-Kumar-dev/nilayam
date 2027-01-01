import { router } from 'expo-router';

import { kinds } from '../kinds';
import type { Spent } from '../money';
import { Payment } from './payment';

function show(item: Spent) {
  const id = String(item.id);
  if (item.from === 'expense') router.push({ pathname: '/expense', params: { id } });
  else if (item.from === 'thing') router.push({ pathname: '/history', params: { id } });
  else router.push({ pathname: '/regular', params: { id } });
}

type Props = {
  item: Spent;
  /** Before it is shown, such as to close a panel. */
  onLeave?: () => void;
};

/** Something paid. Tapping it opens where it was written down. */
export const SpentRow = ({ item, onLeave }: Props) => (
  <Payment
    kind={item.kind}
    name={item.name}
    line={
      item.from === 'thing'
        ? `For ${item.thing}`
        : item.from === 'regular'
          ? 'Regular'
          : kinds[item.kind].label
    }
    amount={item.amount}
    onPress={() => {
      onLeave?.();
      show(item);
    }}
  />
);
