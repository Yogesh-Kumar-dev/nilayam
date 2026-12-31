import { useLocalSearchParams } from 'expo-router';

import { PaperForm } from '@/features/papers/screens/paper-form';
import { toId } from '@/shared/lib/to-id';

export default function EditPaperRoute() {
  const { id, thing, issue, shared } = useLocalSearchParams<{
    id?: string;
    thing?: string;
    issue?: string;
    shared?: string;
  }>();
  return (
    <PaperForm id={toId(id)} thing={toId(thing)} issue={toId(issue)} shared={shared === '1'} />
  );
}
