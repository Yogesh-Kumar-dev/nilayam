import { addDatabaseChangeListener } from 'expo-sqlite';
import { useEffect, useEffectEvent, useState } from 'react';

import type { Db } from './client';
import { useDb } from './provider';

/**
 * Runs a query and runs it again whenever the database changes. SQLite reports
 * each row separately, so a burst of changes is collected into one run.
 */
export function useQuery<T>(run: (db: Db) => T): T {
  const db = useDb();
  const [result, setResult] = useState(() => run(db));
  const refresh = useEffectEvent(() => setResult(run(db)));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const subscription = addDatabaseChangeListener(() => {
      clearTimeout(timer);
      timer = setTimeout(refresh, 0);
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  return result;
}
