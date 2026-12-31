import { Redirect, useLocalSearchParams } from 'expo-router';

import { LikedScreen } from '@/features/meals/screens/liked-screen';
import { isTableMeal } from '@/features/meals/table';

export default function LikedRoute() {
  const { meal } = useLocalSearchParams<{ meal: string }>();
  return isTableMeal(meal) ? <LikedScreen start={meal} /> : <Redirect href="/meals" />;
}
