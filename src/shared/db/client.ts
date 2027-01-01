import Constants, { ExecutionEnvironment } from 'expo-constants';
import { getRandomBytes } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { openDatabaseAsync, openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { Platform } from 'react-native';

import { seedMeals } from '@/features/meals/seed';

import { finishRestore } from '@/shared/backup/restored';
import { startWelcome } from '@/shared/profile/welcome';

import migrations from '../../../drizzle/migrations';
import * as schema from './schema';

const KEY_NAME = 'nilayam.db.key';
const DB_NAME = 'nilayam.db';

const createDb = (client: SQLiteDatabase) => drizzle(client, { schema });
export type Db = ReturnType<typeof createDb>;

/** SQLCipher is missing from Expo Go and the browser. Allowed in development only. */
const canSkipEncryption =
  __DEV__ &&
  (Platform.OS === 'web' ||
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient);

/** As SQLCipher wants it: a raw key, so no slow stretching on each start. */
export const databaseKey = () => `x'${getOrCreateKey()}'`;

function getOrCreateKey(): string {
  const saved = SecureStore.getItem(KEY_NAME);
  if (saved) return saved;
  const key = Array.from(getRandomBytes(32), (b) => b.toString(16).padStart(2, '0')).join('');
  SecureStore.setItem(KEY_NAME, key, {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
  });
  return key;
}

function open(): SQLiteDatabase {
  const options = { enableChangeListener: true };
  if (canSkipEncryption) return openDatabaseSync('nilayam-dev.db', options);

  const client = openDatabaseSync(DB_NAME, options);
  // Must be the first statement. Without SQLCipher it silently does nothing and
  // the file stays readable, so check for SQLCipher and refuse to continue.
  client.execSync(`PRAGMA key = "${databaseKey()}"`);
  if (!client.getFirstSync('PRAGMA cipher_version')) {
    client.closeSync();
    throw new Error('This build cannot encrypt the database. Rebuild it with SQLCipher enabled.');
  }
  return client;
}

async function prepare(): Promise<Db> {
  if (Platform.OS === 'web') {
    // The browser loads SQLite in a worker. Calls that don't wait fail until it's up.
    await (await openDatabaseAsync(':memory:')).closeAsync();
  }
  if (!canSkipEncryption) await finishRestore(DB_NAME);
  const client = open();
  client.execSync('PRAGMA journal_mode = WAL');
  client.execSync('PRAGMA foreign_keys = ON');
  const db = createDb(client);
  // Before the tables are made, a new database has none.
  const fresh = !client.getFirstSync("SELECT 1 FROM sqlite_master WHERE name = 'app_meta'");
  await migrate(db, migrations);
  if (fresh) startWelcome(db);
  seedMeals(db);
  return db;
}

let ready: Promise<Db> | undefined;

/** Opens, migrates and seeds the database once per launch. */
export function getDb(): Promise<Db> {
  ready ??= prepare().catch((error: unknown) => {
    ready = undefined; // let "Try again" start over
    throw error;
  });
  return ready;
}
