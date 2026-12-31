import { Redirect, useLocalSearchParams } from 'expo-router';

import { isMealType } from '@/features/meals/constants';
import { PicksScreen } from '@/features/meals/screens/picks-screen';

export default function PicksRoute() {
  const { meal } = useLocalSearchParams<{ meal: string }>();
  return isMealType(meal) ? <PicksScreen meal={meal} /> : <Redirect href="/meals" />;
}
