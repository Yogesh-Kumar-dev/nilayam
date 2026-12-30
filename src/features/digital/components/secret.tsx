import { useEffect, useState } from 'react';

import { Text } from '@/shared/ui/text';

const SHOW_FOR = 10;

/** Which password is showing, and for how many more seconds. One at a time. */
export function useReveal() {
  const [shown, setShown] = useState<{ id: number; left: number } | null>(null);
  const showing = shown !== null;
  useEffect(() => {
    if (!showing) return;
    const timer = setInterval(
      () => setShown((s) => (s && s.left > 1 ? { ...s, left: s.left - 1 } : null)),
      1000,
    );
    return () => clearInterval(timer);
  }, [showing]);
  return {
    shown,
    toggle: (id: number) => setShown((s) => (s?.id === id ? null : { id, left: SHOW_FOR })),
  };
}

/** Always as many dots, so they don't tell how long it is. */
export const Secret = ({ text }: { text: string | null }) =>
  text === null ? (
    <Text accessibilityLabel="Hidden password" className="text-[20px] leading-6 text-foreground">
      ••••••••
    </Text>
  ) : (
    // In this lettering a 1, an l and an I look different.
    <Text selectable={false} className="text-body leading-6 text-foreground" style={{ fontFamily: 'monospace' }}>
      {text}
    </Text>
  );
