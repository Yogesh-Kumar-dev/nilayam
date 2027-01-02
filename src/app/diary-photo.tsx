import { useLocalSearchParams } from 'expo-router';

import { DiaryPhotoScreen } from '@/features/diary/screens/photo-screen';
import { toDay } from '@/shared/lib/to-id';

export default function DiaryPhotoRoute() {
  const { day } = useLocalSearchParams<{ day?: string }>();
  return <DiaryPhotoScreen day={toDay(day)} />;
}
