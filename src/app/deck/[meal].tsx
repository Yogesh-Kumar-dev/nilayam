import { Redirect, useLocalSearchParams } from 'expo-router';

import { isMealType } from '@/features/meals/constants';
import { DeckScreen } from '@/features/meals/screens/deck-screen';

export default function DeckRoute() {
  const { meal } = useLocalSearchParams<{ meal: string }>();
  return isMealType(meal) ? <DeckScreen meal={meal} /> : <Redirect href="/meals" />;
}
