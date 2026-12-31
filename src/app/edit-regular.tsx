import { useLocalSearchParams } from 'expo-router';

import { RegularForm } from '@/features/money/screens/regular-form';
import { toId } from '@/shared/lib/to-id';

export default function EditRegularRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <RegularForm id={toId(id)} />;
}
