import { File } from 'expo-file-system';
import { defaultDatabaseDirectory } from 'expo-sqlite';

export const databasePath = (name: string) => `${defaultDatabaseDirectory}/${name}`;
export const databaseFile = (name: string) => new File(`file://${databasePath(name)}`);

/** A restored database, complete and waiting to take the place of the current one. */
export const RESTORED = 'nilayam-restored.db';

/**
 * Swaps it in before anything is open. If this is cut short, the restored file is
 * still there and the next start does it again.
 */
export async function finishRestore(name: string) {
  const restored = databaseFile(RESTORED);
  if (!restored.exists) return;
  for (const part of ['', '-wal', '-shm', '-journal']) {
    const old = databaseFile(name + part);
    if (old.exists) old.delete();
  }
  await restored.move(databaseFile(name));
}
