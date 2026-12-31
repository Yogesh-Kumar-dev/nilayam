import { useLocalSearchParams } from 'expo-router';

import { HealthScreen } from '@/features/family/screens/health-screen';
import { toId } from '@/shared/lib/to-id';

export default function PersonHealthRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <HealthScreen id={toId(id)} />;
}
