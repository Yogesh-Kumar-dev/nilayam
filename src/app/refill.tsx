import { useLocalSearchParams } from 'expo-router';

import { RefillScreen } from '@/features/health/screens/refill-screen';

export default function RefillRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <RefillScreen id={id && /^\d+$/.test(id) ? Number(id) : undefined} />;
}
