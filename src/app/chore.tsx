import { useLocalSearchParams } from 'expo-router';

import { toId } from '@/shared/lib/to-id';
import { ChoreForm } from '@/features/household/screens/chore-form';

export default function ChoreRoute() {
  const { id, thing } = useLocalSearchParams<{ id?: string; thing?: string }>();
  return <ChoreForm id={toId(id)} thing={toId(thing)} />;
}
