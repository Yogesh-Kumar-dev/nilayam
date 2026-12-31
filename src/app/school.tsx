import { useLocalSearchParams } from 'expo-router';

import { SchoolForm } from '@/features/family/screens/school-form';
import { toId } from '@/shared/lib/to-id';

export default function SchoolRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <SchoolForm id={toId(id)} />;
}
