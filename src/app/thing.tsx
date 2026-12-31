import { useLocalSearchParams } from 'expo-router';

import { ThingScreen } from '@/features/household/screens/thing-screen';
import { toId } from '@/shared/lib/to-id';

export default function ThingRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <ThingScreen key={id} id={toId(id)} />;
}
