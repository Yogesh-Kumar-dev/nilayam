import { useLocalSearchParams } from 'expo-router';

import { ContactForm } from '@/features/household/screens/contact-form';
import { toId } from '@/shared/lib/to-id';

export default function EditContactRoute() {
  const { id, thing } = useLocalSearchParams<{ id?: string; thing?: string }>();
  return <ContactForm id={toId(id)} thing={toId(thing)} />;
}
