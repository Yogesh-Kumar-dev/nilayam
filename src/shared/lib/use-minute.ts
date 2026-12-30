import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** The time in milliseconds, updated as each minute starts and on returning to the app. */
export function useMinute(): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      setNow(Date.now());
      timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    };
    timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    const subscription = AppState.addEventListener('change', (s) => s === 'active' && tick());
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  return now;
}
