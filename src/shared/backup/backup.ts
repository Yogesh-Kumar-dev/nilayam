import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { reloadAsync } from 'expo-updates';

import { databaseKey, type Db } from '@/shared/db/client';
import { dayKey } from '@/shared/lib/dates';

import migrations from '../../../drizzle/migrations';
import { databaseFile, databasePath, RESTORED } from './restored';

/** `restart` means it worked, but Nilayam has to be closed and opened by hand. */
export type RestoreProblem = 'wrong' | 'newer' | 'restart';

// SQLCipher does the encryption. It stretches the password itself, and checks that
// no byte of the file has changed.
const OUTGOING = 'backup-outgoing.db';
const INCOMING = 'backup-incoming.db';
const UNFINISHED = 'backup-unfinished.db';

const remove = (name: string) => {
  const file = databaseFile(name);
  if (file.exists) file.delete();
};

/** Null if the person changed their mind. */
async function unlessCancelled<T>(pick: Promise<T>): Promise<T | null> {
  try {
    return await pick;
  } catch (error) {
    if (error instanceof Error && /cancel/i.test(error.message)) return null;
    throw error;
  }
}

/** Writes everything to one encrypted file, hands it over, and takes it away again. */
async function withBackup<T>(
  db: Db,
  password: string,
  give: (file: File) => Promise<T>,
): Promise<T> {
  const client = db.$client;
  remove(OUTGOING);
  try {
    await client.runAsync('ATTACH DATABASE ? AS outgoing KEY ?', databasePath(OUTGOING), password);
    try {
      await client.getFirstAsync("SELECT sqlcipher_export('outgoing')");
    } finally {
      await client.execAsync('DETACH DATABASE outgoing');
    }
    return await give(databaseFile(OUTGOING));
  } finally {
    remove(OUTGOING);
  }
}
const nameToday = () => `Nilayam backup ${dayKey(new Date())}.nilayam`;
const TYPE = 'application/octet-stream';

/** Saves it in a folder the person picks. False if they didn't. */
export async function saveBackup(db: Db, password: string): Promise<boolean> {
  const folder = await unlessCancelled(Directory.pickDirectoryAsync());
  if (!folder) return false;
  return withBackup(db, password, async (backup) => {
    const bytes = await backup.bytes();
    const file = folder.createFile(nameToday(), TYPE);
    file.write(bytes);
    // A backup that was cut short is worse than none.
    if ((await file.bytes()).length !== bytes.length) {
      throw new Error('The file could not be written in full.');
    }
    return true;
  });
}

/**
 * Opens the phone's share menu, for Drive, WhatsApp or email. The menu never says whether
 * it was sent, and the other app may still be reading the copy, so it stays until the next
 * time. It is encrypted with their password.
 */
export async function sendBackup(db: Db, password: string): Promise<void> {
  const folder = new Directory(Paths.cache, 'backups');
  if (folder.exists) folder.delete();
  folder.create({ intermediates: true });
  const copy = new File(folder, nameToday());
  await withBackup(db, password, (backup) => backup.copy(copy));
  await shareAsync(copy.uri, { mimeType: TYPE, dialogTitle: 'Send your backup' });
}

export async function pickBackup(): Promise<{ name: string; uri: string } | null> {
  const picked = await File.pickFileAsync({});
  return picked.canceled ? null : { name: picked.result.name, uri: picked.result.uri };
}

/** Replaces everything with what is in the file, then starts Nilayam again. */
export async function restoreBackup(
  db: Db,
  uri: string,
  password: string,
): Promise<RestoreProblem | null> {
  const client = db.$client;
  remove(INCOMING);
  remove(UNFINISHED);
  const incoming = databaseFile(INCOMING);
  incoming.create();
  incoming.write(await new File(uri).bytes());

  try {
    try {
      await client.runAsync(
        'ATTACH DATABASE ? AS incoming KEY ?',
        databasePath(INCOMING),
        password,
      );
    } catch {
      return 'wrong';
    }
    try {
      const steps = await client
        .getFirstAsync<{ n: number }>('SELECT count(*) AS n FROM incoming.__drizzle_migrations')
        .catch(() => null);
      if (!steps) return 'wrong';
      if (steps.n > migrations.journal.entries.length) return 'newer';

      await client.runAsync(
        'ATTACH DATABASE ? AS unfinished KEY ?',
        databasePath(UNFINISHED),
        databaseKey(),
      );
      try {
        await client.getFirstAsync("SELECT sqlcipher_export('unfinished', 'incoming')");
      } finally {
        await client.execAsync('DETACH DATABASE unfinished');
      }
    } finally {
      await client.execAsync('DETACH DATABASE incoming');
    }
    remove(RESTORED);
    // Only a complete copy gets this name. `finishRestore` swaps it in on the next start.
    await databaseFile(UNFINISHED).move(databaseFile(RESTORED));
  } finally {
    remove(INCOMING);
    remove(UNFINISHED);
  }
  try {
    // Left open, it would tidy up after itself on top of the new database.
    await client.closeAsync();
    await reloadAsync();
    return null;
  } catch {
    return 'restart';
  }
}
