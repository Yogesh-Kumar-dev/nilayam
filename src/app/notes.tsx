import { useLocalSearchParams } from 'expo-router';

import { NotesScreen } from '@/features/family/screens/notes-screen';
import { toId } from '@/shared/lib/to-id';

export default function NotesRoute() {
  const { person, kind } = useLocalSearchParams<{ person?: string; kind?: string }>();
  return <NotesScreen person={toId(person)} kind={kind} />;
}
