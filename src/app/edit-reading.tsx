import { useLocalSearchParams } from 'expo-router';

import { ReadingForm } from '@/features/devotion/screens/reading-form';
import { toId } from '@/shared/lib/to-id';

export default function EditReadingRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <ReadingForm id={toId(id)} />;
}
