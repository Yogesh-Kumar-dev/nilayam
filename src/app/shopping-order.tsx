import { useLocalSearchParams } from 'expo-router';

import { OrderScreen } from '@/features/shopping/screens/order-screen';
import { toId } from '@/shared/lib/to-id';

export default function ShoppingOrderRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <OrderScreen id={toId(id)} />;
}
