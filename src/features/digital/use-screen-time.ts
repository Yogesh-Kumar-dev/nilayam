import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useToday } from '@/shared/lib/use-today';
import { getApps, getUsage, hasAccess, isSupported } from '@/shared/usage/device';
import type { PhoneApp } from '@/shared/usage/types';

import { edgesFor, toDays, type DayTime } from './screen-time';

export type ScreenTime =
  | { status: 'loading' | 'unsupported' | 'blocked' }
  | { status: 'ready'; days: DayTime[]; byNowYesterday: number; apps: PhoneApp[] };

const REFRESH_MS = 60_000;

/** The last week on screen, read from the phone each time and never saved. */
export function useScreenTime(): ScreenTime {
  const today = useToday();
  const focused = useIsFocused();
  const [state, setState] = useState<ScreenTime>({
    status: !isSupported ? 'unsupported' : hasAccess() ? 'loading' : 'blocked',
  });

  useEffect(() => {
    if (!focused || !isSupported) return;
    let active = true;
    const read = async () => {
      if (!hasAccess()) {
        if (active) setState({ status: 'blocked' });
        return;
      }
      const [apps, spans] = await Promise.all([getApps(), getUsage(edgesFor(today, Date.now()))]);
      if (active) setState({ status: 'ready', apps, ...toDays(today, spans, apps) });
    };
    const update = () => void read().catch(() => {});
    update();
    const timer = setInterval(update, REFRESH_MS);
    const subscription = AppState.addEventListener('change', (s) => s === 'active' && update());
    return () => {
      active = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, [focused, today]);

  return state;
}
