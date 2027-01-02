import { Redirect, useLocalSearchParams } from 'expo-router';

import { ChoicesScreen } from '@/features/meals/screens/choices-screen';
import { isTableMeal } from '@/features/meals/table';
import { toId } from '@/shared/lib/to-id';

export default function ChoicesRoute() {
  const { meal, person } = useLocalSearchParams<{ meal: string; person?: string }>();
  const id = toId(person);
  return isTableMeal(meal) && id !== undefined ? (
    <ChoicesScreen key={`${meal}:${id}`} meal={meal} person={id} />
  ) : (
    <Redirect href="/meals" />
  );
}
