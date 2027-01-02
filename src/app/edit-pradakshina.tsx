import { useLocalSearchParams } from 'expo-router';

import { PradakshinaForm } from '@/features/devotion/screens/pradakshina-form';
import { toId } from '@/shared/lib/to-id';

export default function EditPradakshinaRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <PradakshinaForm id={toId(id)} />;
}
