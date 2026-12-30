import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';
import { View } from 'react-native';

import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';

import { getDb, type Db } from './client';

const DbContext = createContext<Db | null>(null);

export function useDb(): Db {
  const db = use(DbContext);
  if (!db) throw new Error('useDb must be used inside DbProvider');
  return db;
}

type Props = PropsWithChildren<{ onSettled: () => void }>;

export function DbProvider({ children, onSettled }: Props) {
  const [db, setDb] = useState<Db | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getDb()
      .then((value) => active && setDb(value))
      .catch((e: unknown) => active && setError(e instanceof Error ? e : new Error(String(e))))
      .finally(() => active && onSettled());
    return () => {
      active = false;
    };
  }, [attempt, onSettled]);

  if (error) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-background px-8">
        <Text className="text-center font-display text-heading text-foreground">
          Your data couldn’t be opened
        </Text>
        <Text className="text-center text-body text-muted">{error.message}</Text>
        <Button
          label="Try again"
          main
          onPress={() => {
            setError(null);
            setAttempt((n) => n + 1);
          }}
        />
      </View>
    );
  }

  if (!db) return null;
  return <DbContext value={db}>{children}</DbContext>;
}
