import { useLocalSearchParams } from 'expo-router';

import { DiaryScreen } from '@/features/diary/screens/diary-screen';
import { toDay } from '@/shared/lib/to-id';

export default function DiaryRoute() {
  const { day } = useLocalSearchParams<{ day?: string }>();
  return <DiaryScreen day={toDay(day)} />;
}
