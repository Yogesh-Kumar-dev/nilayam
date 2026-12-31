import { useLocalSearchParams } from 'expo-router';

import { ReadingScreen } from '@/features/devotion/screens/reading-screen';
import { toId } from '@/shared/lib/to-id';

export default function ReadingRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <ReadingScreen key={id} id={toId(id)} />;
}
