import { useLocalSearchParams } from 'expo-router';

import { ReachForm } from '@/features/family/screens/reach-form';
import { toId } from '@/shared/lib/to-id';

export default function ReachRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <ReachForm id={toId(id)} />;
}
