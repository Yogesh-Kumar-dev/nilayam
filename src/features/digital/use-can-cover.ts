import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { canCover } from '@/shared/usage/device';

/** Whether the phone lets us cover an app. Checked again on returning from its settings. */
export function useCanCover(): boolean {
  const [allowed, setAllowed] = useState(canCover);
  const focused = useIsFocused();

  useEffect(() => {
    if (!focused) return;
    const check = () => setAllowed(canCover());
    check();
    const subscription = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => subscription.remove();
  }, [focused]);

  return allowed;
}
