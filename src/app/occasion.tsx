import { useLocalSearchParams } from 'expo-router';

import { OccasionForm } from '@/features/devotion/screens/occasion-form';
import { toId } from '@/shared/lib/to-id';

export default function OccasionRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <OccasionForm id={toId(id)} />;
}
