import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useQuery } from '@/shared/db/use-query';
import { setLimits } from '@/shared/usage/device';

import { getLimits, toWatch } from './limits';

/** Passes the limits to the phone, which watches them while Nilayam is closed. */
export function LimitSync() {
  const json = useQuery((db) => JSON.stringify(toWatch(getLimits(db))));

  useEffect(() => {
    const send = () => void setLimits(JSON.parse(json)).catch(() => {});
    send();
    // Usage access or exact alarms may have been allowed in the meantime.
    const subscription = AppState.addEventListener('change', (s) => s === 'active' && send());
    return () => subscription.remove();
  }, [json]);

  return null;
}
