import { useLocalSearchParams } from 'expo-router';

import { NoteScreen } from '@/features/shopping/screens/note-screen';
import { toId } from '@/shared/lib/to-id';

export default function ShoppingNoteRoute() {
  const { id, new: fresh, name } = useLocalSearchParams<{
    id?: string;
    new?: string;
    name?: string;
  }>();
  return <NoteScreen key={id ?? 'new'} id={toId(id)} fresh={fresh === '1'} name={name} />;
}
