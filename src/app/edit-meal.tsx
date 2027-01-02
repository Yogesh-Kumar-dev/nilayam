import { Redirect, useLocalSearchParams } from 'expo-router';

import { EditMealScreen } from '@/features/meals/screens/edit-meal-screen';
import { isMonday } from '@/shared/lib/dates';

export default function EditMealRoute() {
  const { week, day, slot, scope } = useLocalSearchParams<{
    week: string;
    day: string;
    slot: string;
    scope?: string;
  }>();
  const valid = isMonday(week ?? '') && /^[0-6]$/.test(day ?? '') && Boolean(slot);
  return valid ? (
    <EditMealScreen
      // One meal can follow another here, and each starts afresh.
      key={`${week}:${day}:${slot}`}
      week={week}
      weekday={Number(day)}
      slotId={slot}
      startScope={scope === 'every' ? 'every' : 'week'}
    />
  ) : (
    <Redirect href="/meals" />
  );
}
