import { useLocalSearchParams } from 'expo-router';

import { HealthForm } from '@/features/family/screens/health-screen';
import { toId } from '@/shared/lib/to-id';

export default function EditPersonHealthRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <HealthForm id={toId(id)} />;
}
