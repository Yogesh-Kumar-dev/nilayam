import { useLocalSearchParams } from 'expo-router';

import { PersonScreen } from '@/features/family/screens/person-screen';
import { toId } from '@/shared/lib/to-id';

export default function PersonRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <PersonScreen key={id} id={toId(id)} />;
}
