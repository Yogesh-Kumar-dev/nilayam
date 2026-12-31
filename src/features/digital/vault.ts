import { create } from 'zustand';

import { authenticate, setSecure } from '@/shared/vault/device';

/** Whether the passwords are unlocked right now. Never saved. */
export const useVault = create<{ open: boolean }>(() => ({ open: false }));

export async function unlockVault() {
  if (!(await authenticate('Open your locked room'))) return;
  // Before anything secret is drawn.
  await setSecure(true);
  useVault.setState({ open: true });
}
export const lockVault = () => useVault.setState({ open: false });

let busy = false;
/** Whether the phone's own camera or picker is open on top of us. */
export const isAwayOnPurpose = () => busy;
/** Doesn't lock while something we opened is on screen, such as the camera. */
export async function withoutLocking<T>(run: () => Promise<T>): Promise<T> {
  busy = true;
  try {
    return await run();
  } finally {
    busy = false;
  }
}
