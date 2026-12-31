import { useLocalSearchParams } from 'expo-router';

import { RegularScreen } from '@/features/money/screens/regular-screen';
import { toId } from '@/shared/lib/to-id';

export default function RegularRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <RegularScreen id={toId(id)} />;
}
