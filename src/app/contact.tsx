import { useLocalSearchParams } from 'expo-router';

import { ContactScreen } from '@/features/household/screens/contact-screen';
import { toId } from '@/shared/lib/to-id';

export default function ContactRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <ContactScreen id={toId(id)} />;
}
