import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AppState } from 'react-native';

/** Counts are saved once the tapping rests, as each save replans every reminder. */
const REST_MS = 1500;

/** Taps since the screen opened. `save` gets those it hasn't had, also on leaving. */
export function useTaps(save: (more: number) => void) {
  const [taps, setTaps] = useState(0);
  const saved = useRef(0);
  const keep = useEffectEvent(() => {
    save(taps - saved.current);
    saved.current = taps;
  });
  useEffect(() => {
    const rest = setTimeout(() => keep(), REST_MS);
    return () => clearTimeout(rest);
  }, [taps]);
  useEffect(() => {
    const away = AppState.addEventListener('change', (state) => state !== 'active' && keep());
    return () => {
      away.remove();
      keep();
    };
  }, []);
  return [taps, setTaps] as const;
}
