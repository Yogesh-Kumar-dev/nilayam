import type { SyncDb } from '@/shared/db/types';
import { getValue, setValue } from '@/shared/db/values';

const KEY = 'family.name';

/** One name for the whole house. Empty until someone gives it one. */
export const getFamilyName = (db: SyncDb) => getValue(db, KEY, { name: '' }).name;
export const setFamilyName = (db: SyncDb, name: string) =>
  setValue(db, KEY, { name: name.trim().replace(/\s+/g, ' ') });

/** "Rao family". What was typed stays as it is if it already says so. */
export const callFamily = (name: string) =>
  !name
    ? 'The family house'
    : /\b(family|house|home|nilayam|illu)$/i.test(name)
      ? name
      : `${name} family`;
