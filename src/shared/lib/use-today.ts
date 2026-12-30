import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { dayKey } from './dates';

/** Today's date. Updates when the app is reopened on another day. */
export function useToday(): string {
  const [today, setToday] = useState(() => dayKey(new Date()));

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(dayKey(new Date()));
    });
    return () => subscription.remove();
  }, []);

  return today;
}
