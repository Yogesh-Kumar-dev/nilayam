import { useEffect, useState } from 'react';

import { MOMENT_MS, type Moment } from './deity-types';

/** The moment until it is over, and then `idle`. */
export function useMoment(moment: Moment): Moment {
  const [over, setOver] = useState<Moment | null>(null);
  useEffect(() => {
    if (moment === 'idle') return;
    const timer = setTimeout(() => setOver(moment), MOMENT_MS[moment]);
    return () => clearTimeout(timer);
  }, [moment]);
  return over === moment ? 'idle' : moment;
}
