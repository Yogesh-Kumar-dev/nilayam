import { sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** Small app-wide values, such as which seed version has been loaded. */
export const appMeta = sqliteTable('app_meta', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

// Each feature owns its tables. Re-export them here so migrations see them.
export * from '@/features/devotion/schema';
export * from '@/features/diary/schema';
export * from '@/features/digital/schema';
export * from '@/features/family/schema';
export * from '@/features/health/schema';
export * from '@/features/household/schema';
export * from '@/features/meals/schema';
export * from '@/features/money/schema';
export * from '@/features/papers/schema';
export * from '@/features/reminders/schema';
export * from '@/features/shopping/schema';
