import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** The time in milliseconds, updated every minute and on returning to the app. */
export function useMinute(): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 60_000);
    const subscription = AppState.addEventListener('change', (s) => s === 'active' && tick());
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  return now;
}
