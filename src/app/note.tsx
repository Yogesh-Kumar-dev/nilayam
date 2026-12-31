import { useLocalSearchParams } from 'expo-router';

import { NoteForm } from '@/features/family/screens/note-form';
import { toId } from '@/shared/lib/to-id';

export default function NoteRoute() {
  const { id, person, kind } = useLocalSearchParams<{ id?: string; person?: string; kind?: string }>();
  return <NoteForm id={toId(id)} person={toId(person)} kind={kind} />;
}
