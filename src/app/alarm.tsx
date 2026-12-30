import { useLocalSearchParams } from 'expo-router';

import { AlarmScreen } from '@/features/reminders/screens/alarm-screen';

export default function AlarmRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  // A new alarm can arrive while the last one is still open.
  return <AlarmScreen key={id} id={id} />;
}
