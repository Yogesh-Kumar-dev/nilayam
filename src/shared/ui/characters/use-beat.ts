import { useEffect } from 'react';
import { Easing, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

/** One round of three knocks and a rest, the same length as the sound. */
export const BEAT_MS = 2800;

/** Runs from 0 to 1 with each round, for the arm, the door and the marks together. */
export function useBeat(running: boolean) {
  const beat = useSharedValue(0);
  const still = useReducedMotion();
  useEffect(() => {
    beat.set(0);
    if (running && !still) {
      beat.set(withRepeat(withTiming(1, { duration: BEAT_MS, easing: Easing.linear }), -1));
    }
  }, [beat, running, still]);
  return beat;
}
