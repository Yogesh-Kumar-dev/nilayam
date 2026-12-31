import { useLocalSearchParams } from 'expo-router';

import { NotePhotoScreen } from '@/features/family/screens/note-photo-screen';
import { toId } from '@/shared/lib/to-id';

export default function NotePhotoRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <NotePhotoScreen id={toId(id)} />;
}
