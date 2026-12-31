import { useLocalSearchParams } from 'expo-router';

import { PersonForm } from '@/features/family/screens/person-form';
import { toId } from '@/shared/lib/to-id';

export default function EditPersonRoute() {
  const { id, contact } = useLocalSearchParams<{ id?: string; contact?: string }>();
  return <PersonForm id={toId(id)} contact={toId(contact)} />;
}
