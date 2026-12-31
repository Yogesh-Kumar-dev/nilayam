import { useLocalSearchParams } from 'expo-router';

import { ThingForm } from '@/features/household/screens/thing-form';
import { toId } from '@/shared/lib/to-id';

export default function EditThingRoute() {
  const { id, picture, name } = useLocalSearchParams<{ id?: string; picture?: string; name?: string }>();
  return <ThingForm id={toId(id)} picture={picture} name={name} />;
}
