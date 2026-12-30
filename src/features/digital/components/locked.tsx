import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';

import { rooms } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { Doorway } from '@/shared/ui/icon-button';
import { Text } from '@/shared/ui/text';
import { hasPhoneLock, openLockSettings } from '@/shared/vault/device';

import { unlockVault } from '../vault';

/** Stands in for anything secret until the phone's owner unlocks it. */
export function Locked() {
  const [canLock, setCanLock] = useState(true);
  useEffect(() => {
    const check = () => void hasPhoneLock().then(setCanLock);
    check();
    const subscription = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => subscription.remove();
  }, []);

  return (
    <View className="px-3 pt-8">
      <Doorway icon="lock" color={rooms.digital.walls[2]} />
      <Text
        accessibilityRole="header"
        className="mt-5 text-center font-display text-heading text-foreground"
      >
        {canLock ? 'Your passwords are locked' : 'Lock your phone first'}
      </Text>
      <Text className="mb-5 mt-1 text-center text-body text-muted">
        {canLock
          ? 'Open them with your fingerprint or your phone’s PIN.'
          : 'This phone has no PIN or fingerprint, so anyone holding it could open your passwords.'}
      </Text>
      {canLock ? (
        <Button label="Unlock" main onPress={unlockVault} />
      ) : (
        <Button label="Open phone settings" main onPress={openLockSettings} />
      )}
    </View>
  );
}
