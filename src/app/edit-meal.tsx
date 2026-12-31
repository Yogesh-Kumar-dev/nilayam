import { Redirect, useLocalSearchParams } from 'expo-router';

import { EditMealScreen } from '@/features/meals/screens/edit-meal-screen';
import { isMonday } from '@/shared/lib/dates';

export default function EditMealRoute() {
  const { week, day, slot } = useLocalSearchParams<{ week: string; day: string; slot: string }>();
  const valid = isMonday(week ?? '') && /^[0-6]$/.test(day ?? '') && Boolean(slot);
  return valid ? (
    <EditMealScreen week={week} weekday={Number(day)} slotId={slot} />
  ) : (
    <Redirect href="/meals" />
  );
}
