import { useLocalSearchParams } from 'expo-router';

import { SendNoteScreen } from '@/features/shopping/screens/send-note-screen';
import { toId } from '@/shared/lib/to-id';

export default function SendNoteRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <SendNoteScreen id={toId(id)} />;
}
