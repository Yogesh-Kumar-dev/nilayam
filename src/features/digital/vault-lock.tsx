import { usePathname } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { clearPapers } from '@/shared/papers/device';
import { setSecure } from '@/shared/vault/device';

import { isAwayOnPurpose, lockVault, useVault } from './vault';

const INSIDE = [
  '/digital',
  '/password',
  '/edit-password',
  '/paper',
  '/edit-paper',
  '/person-health',
  '/edit-person-health',
];
/** Even with our own camera open, nobody needs longer than this. */
const LONGEST_AWAY = 3 * 60_000;

/** Locks the passwords on leaving their room or the app. */
export function VaultLock() {
  const open = useVault((s) => s.open);
  const inside = INSIDE.includes(usePathname());

  // Copies made for sending, from the last time.
  useEffect(clearPapers, []);

  useEffect(() => {
    if (!inside) lockVault();
  }, [inside]);

  useEffect(() => {
    let leftAt = 0;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        leftAt = Date.now();
        if (!isAwayOnPurpose()) lockVault();
      }
      if (state === 'active' && leftAt && Date.now() - leftAt > LONGEST_AWAY) lockVault();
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
