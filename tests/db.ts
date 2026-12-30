import { drizzle } from 'drizzle-orm/sql-js';
import { migrate } from 'drizzle-orm/sql-js/migrator';
import initSqlJs from 'sql.js';

// SQLite compiled to WebAssembly, so installing never needs a C++ compiler.
const SQL = await initSqlJs();

/** An in-memory database built from the real migrations. */
export function createTestDb() {
  const client = new SQL.Database();
  client.run('PRAGMA foreign_keys = ON');
  const db = drizzle(client);
  migrate(db, { migrationsFolder: 'drizzle' });
  return db;
}
