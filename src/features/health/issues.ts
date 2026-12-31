import { desc, eq, isNull } from 'drizzle-orm';

import type { SyncDb } from '@/shared/db/types';
import { uniqueWords } from '@/shared/lib/words';

import { healthIssues, issueFoods } from './schema';

export type Issue = typeof healthIssues.$inferSelect & {
  /** Foods to avoid, as they were typed. */
  foods: string[];
};
export type IssueInput = Pick<Issue, 'name' | 'kind' | 'startedOn' | 'endedOn' | 'note' | 'foods'>;

export function getIssues(db: SyncDb): Issue[] {
  const foods = db.select().from(issueFoods).all();
  return db
    .select()
    .from(healthIssues)
    .orderBy(desc(healthIssues.startedOn), desc(healthIssues.id))
    .all()
    .map((issue) => ({
      ...issue,
      foods: foods.filter((f) => f.issueId === issue.id).map((f) => f.name),
    }));
}

/** Adds an issue, or changes the one with this id. */
export function saveIssue(db: SyncDb, { foods, ...input }: IssueInput, id?: number): number {
  const values = { ...input, name: input.name.trim(), note: input.note.trim() };
  return db.transaction((tx) => {
    let issueId = id;
    if (issueId === undefined) {
      issueId = tx.insert(healthIssues).values(values).returning({ id: healthIssues.id }).get().id;
    } else {
      tx.update(healthIssues).set(values).where(eq(healthIssues.id, issueId)).run();
      tx.delete(issueFoods).where(eq(issueFoods.issueId, issueId)).run();
    }
    const savedId = issueId;
    const typed = uniqueWords(foods);
    if (typed.length > 0) {
      tx.insert(issueFoods)
        .values(typed.map((name) => ({ issueId: savedId, name })))
        .run();
    }
    return savedId;
  });
}

/** Its medicines stay, without a link to it. */
export function deleteIssue(db: SyncDb, id: number) {
  db.delete(healthIssues).where(eq(healthIssues.id, id)).run();
}

/** Foods to avoid for the issues you still have. Meals says them, and leaves the rest to the cook. */
export const getAvoidedFoods = (db: SyncDb): string[] =>
  uniqueWords(
    db
      .select({ name: issueFoods.name })
      .from(issueFoods)
      .innerJoin(healthIssues, eq(healthIssues.id, issueFoods.issueId))
      .where(isNull(healthIssues.endedOn))
      .all()
      .map((f) => f.name),
  );
