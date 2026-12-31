import type { Db } from '@/shared/db/client';

// The browser is only for development. Nothing is saved, and the password "wrong" is wrong.
export type RestoreProblem = 'wrong' | 'newer' | 'restart';
export const saveBackup = async (_db: Db, _password: string) => true;
export const pickBackup = async (): Promise<{ name: string; uri: string } | null> => ({
  name: 'Nilayam backup 2026-12-30.nilayam',
  uri: '',
});
export const restoreBackup = async (
  _db: Db,
  _uri: string,
  password: string,
): Promise<RestoreProblem | null> => (password.startsWith('wrong') ? 'wrong' : null);
export const sendBackup = async (_db: Db, _password: string) => {};
