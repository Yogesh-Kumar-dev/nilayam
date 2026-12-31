import { Redirect, useLocalSearchParams } from 'expo-router';

import { TurnScreen } from '@/features/meals/screens/turn-screen';
import { isTableMeal } from '@/features/meals/table';
import { toId } from '@/shared/lib/to-id';

export default function TurnRoute() {
  const { meal, person } = useLocalSearchParams<{ meal: string; person?: string }>();
  const id = toId(person);
  return isTableMeal(meal) && id !== undefined ? (
    <TurnScreen key={`${meal}:${id}`} meal={meal} person={id} />
  ) : (
    <Redirect href="/table" />
  );
}
