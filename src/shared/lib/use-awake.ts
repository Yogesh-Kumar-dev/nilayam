import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useId } from 'react';

/** Keeps the screen on while this is showing. Only a comfort, so it never gets in the way. */
export function useAwake() {
  const tag = useId();
  useEffect(() => {
    const on = activateKeepAwakeAsync(tag).catch(() => {});
    return () => {
      // It can't be turned off before it is on.
      void on.then(() => deactivateKeepAwake(tag)).catch(() => {});
    };
  }, [tag]);
}
