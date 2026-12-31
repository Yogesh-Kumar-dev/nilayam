import { useLocalSearchParams } from 'expo-router';

import { DueForm } from '@/features/household/screens/due-form';
import { toId } from '@/shared/lib/to-id';

export default function DueRoute() {
  const { id, thing } = useLocalSearchParams<{ id?: string; thing?: string }>();
  return <DueForm id={toId(id)} thing={toId(thing)} />;
}
