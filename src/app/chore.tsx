import { useLocalSearchParams } from 'expo-router';

import { ChoreForm } from '@/features/reminders/screens/chore-form';

export default function ChoreRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <ChoreForm id={id && /^\d+$/.test(id) ? Number(id) : undefined} />;
}
