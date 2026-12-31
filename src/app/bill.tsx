import { useLocalSearchParams } from 'expo-router';

import { BillForm } from '@/features/money/screens/bill-form';
import { toId } from '@/shared/lib/to-id';

export default function BillRoute() {
  const { regular, day } = useLocalSearchParams<{ regular?: string; day?: string }>();
  return <BillForm regular={toId(regular)} day={day} />;
}
