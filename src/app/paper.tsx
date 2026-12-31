import { useLocalSearchParams } from 'expo-router';

import { PaperScreen } from '@/features/papers/screens/paper-screen';
import { toId } from '@/shared/lib/to-id';

export default function PaperRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <PaperScreen id={toId(id)} />;
}
