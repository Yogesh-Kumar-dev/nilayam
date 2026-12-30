import { create } from 'zustand';

import { authenticate, setSecure } from '@/shared/vault/device';

/** Whether the passwords are unlocked right now. Never saved. */
export const useVault = create<{ open: boolean }>(() => ({ open: false }));

export async function unlockVault() {
  if (!(await authenticate('Open your passwords'))) return;
  // Before anything secret is drawn.
  await setSecure(true);
  useVault.setState({ open: true });
}
export const lockVault = () => useVault.setState({ open: false });
