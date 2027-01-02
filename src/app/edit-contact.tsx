import { useLocalSearchParams } from 'expo-router';

import { ContactForm } from '@/features/household/screens/contact-form';
import { toId } from '@/shared/lib/to-id';

export default function EditContactRoute() {
  const { id, thing, place } = useLocalSearchParams<{
    id?: string;
    thing?: string;
    place?: string;
  }>();
  return (
    <ContactForm id={toId(id)} thing={toId(thing)} startAs={place ? 'places' : undefined} />
  );
}
