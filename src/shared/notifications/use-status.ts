import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { getStatus } from './device';
import type { Status } from './types';

/** What the phone allows. Checked again on returning to the screen or the app. */
export function useNotificationStatus(): { status: Status | null; refresh: () => void } {
  const [status, setStatus] = useState<Status | null>(null);
  const focused = useIsFocused();

  useEffect(() => {
    if (!focused) return;
    let active = true;
    const check = () => getStatus().then((s) => active && setStatus(s));
    check();
    const subscription = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      active = false;
      subscription.remove();
    };
  }, [focused]);

  return { status, refresh: () => void getStatus().then(setStatus) };
}
