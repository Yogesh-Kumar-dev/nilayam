import { useLocalSearchParams } from 'expo-router';

import { PradakshinaScreen } from '@/features/devotion/screens/pradakshina-screen';
import { toId } from '@/shared/lib/to-id';

export default function PradakshinaRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <PradakshinaScreen key={id} id={toId(id)} />;
}
