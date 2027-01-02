import { useLocalSearchParams } from 'expo-router';

import { DaysScreen } from '@/features/diary/screens/days-screen';
import { toDay } from '@/shared/lib/to-id';

export default function DiaryDaysRoute() {
  const { day } = useLocalSearchParams<{ day?: string }>();
  return <DaysScreen day={toDay(day)} />;
}
