import { useLocalSearchParams } from 'expo-router';

import { DateForm } from '@/features/household/screens/date-form';
import { toId } from '@/shared/lib/to-id';

export default function SpecialDateRoute() {
  const { id, contact } = useLocalSearchParams<{ id?: string; contact?: string }>();
  return <DateForm id={toId(id)} contact={toId(contact)} />;
}
