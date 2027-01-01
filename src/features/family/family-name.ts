import type { SyncDb } from '@/shared/db/types';
import { getValue, setValue } from '@/shared/db/values';

const KEY = 'family.name';

/** One name for the whole house. Empty until someone gives it one. */
export const getFamilyName = (db: SyncDb) => getValue(db, KEY, { name: '' }).name;
export const setFamilyName = (db: SyncDb, name: string) =>
  setValue(db, KEY, { name: name.trim().replace(/\s+/g, ' ') });

/** "Rao Nilayam". What was typed stays as it is if it already says so. */
export function callFamily(name: string): string {
  if (!name) return 'The family house';
  if (/\b(family|house|home|nilayam|illu)$|(నిలయం|ఇల్లు)$/i.test(name)) return name;
  return `${name} ${/[\u0C00-\u0C7F]/.test(name) ? 'నిలయం' : 'Nilayam'}`;
}
