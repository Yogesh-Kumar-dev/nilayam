import { useLocalSearchParams } from 'expo-router';

import { DateForm } from '@/features/household/screens/date-form';

export default function SpecialDateRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <DateForm id={id && /^\d+$/.test(id) ? Number(id) : undefined} />;
}
