import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

/** Fits both expo-sqlite in the app and better-sqlite3 in tests. */
export type SyncDb = BaseSQLiteDatabase<'sync', unknown, Record<string, unknown>>;
