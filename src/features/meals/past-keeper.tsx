import { useEffect } from 'react';

import { useDb } from '@/shared/db/provider';
import { useToday } from '@/shared/lib/use-today';
import { getDiet } from '@/shared/profile/diet';

import { keepPast } from './plan/keep';

/** Writes down the meals of each day once it is over. */
export function PastKeeper() {
  const db = useDb();
  const today = useToday();
  useEffect(() => keepPast(db, today, getDiet(db)), [db, today]);
  return null;
}
