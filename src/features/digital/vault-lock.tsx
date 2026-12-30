import { usePathname } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { setSecure } from '@/shared/vault/device';

import { lockVault, useVault } from './vault';

const INSIDE = ['/digital', '/password', '/edit-password'];

/** Locks the passwords on leaving their room or the app. */
export function VaultLock() {
  const open = useVault((s) => s.open);
  const inside = INSIDE.includes(usePathname());

  useEffect(() => {
    if (!inside) lockVault();
  }, [inside]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') lockVault();
      // Not sooner, or the list of recent apps could still show a password.
      if (state === 'active' && !useVault.getState().open) void setSecure(false);
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    // Again on opening, in case coming back from the phone's own screen turned it off.
    if (open) void setSecure(true);
    else if (AppState.currentState === 'active') void setSecure(false);
  }, [open]);

  return null;
}
