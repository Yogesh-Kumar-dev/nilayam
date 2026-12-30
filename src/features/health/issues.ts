import { desc, eq, inArray, isNull } from 'drizzle-orm';

import { AVOIDABLES, type Avoidable } from '@/features/meals/constants';
import type { SyncDb } from '@/shared/db/types';

import { healthIssues, issueAvoids } from './schema';

export type Issue = typeof healthIssues.$inferSelect & { avoids: Avoidable[] };
export type IssueInput = Pick<
  Issue,
  'name' | 'kind' | 'startedOn' | 'endedOn' | 'note' | 'avoidAction' | 'avoids'
>;

export function getIssues(db: SyncDb): Issue[] {
  const avoids = db.select().from(issueAvoids).all();
  return db
    .select()
    .from(healthIssues)
    .orderBy(desc(healthIssues.startedOn), desc(healthIssues.id))
    .all()
    .map((issue) => {
      const foods = new Set(avoids.filter((a) => a.issueId === issue.id).map((a) => a.food));
      return { ...issue, avoids: AVOIDABLES.filter((food) => foods.has(food)) };
    });
}

/** Adds an issue, or changes the one with this id. */
export function saveIssue(db: SyncDb, { avoids, ...input }: IssueInput, id?: number): number {
  const values = { ...input, name: input.name.trim(), note: input.note.trim() };
  return db.transaction((tx) => {
    let issueId = id;
    if (issueId === undefined) {
      issueId = tx.insert(healthIssues).values(values).returning({ id: healthIssues.id }).get().id;
    } else {
      tx.update(healthIssues).set(values).where(eq(healthIssues.id, issueId)).run();
      tx.delete(issueAvoids).where(eq(issueAvoids.issueId, issueId)).run();
    }
    const savedId = issueId;
    if (avoids.length > 0) {
      tx.insert(issueAvoids).values(avoids.map((food) => ({ issueId: savedId, food }))).run();
    }
    return savedId;
  });
}

/** Its medicines stay, without a link to it. */
export function deleteIssue(db: SyncDb, id: number) {
  db.delete(healthIssues).where(eq(healthIssues.id, id)).run();
}

/** Foods to avoid for issues you still have. Leaving out wins over a warning. */
export function getAvoidedFoods(db: SyncDb): { hide: Set<Avoidable>; warn: Set<Avoidable> } {
  const current = db.select().from(healthIssues).where(isNull(healthIssues.endedOn)).all();
  const hide = new Set<Avoidable>();
  const warn = new Set<Avoidable>();
  if (current.length === 0) return { hide, warn };

  const actions = new Map(current.map((issue) => [issue.id, issue.avoidAction]));
  for (const { issueId, food } of db
    .select()
    .from(issueAvoids)
    .where(inArray(issueAvoids.issueId, [...actions.keys()]))
    .all()) {
    (actions.get(issueId) === 'hide' ? hide : warn).add(food);
  }
  hide.forEach((food) => warn.delete(food));
  return { hide, warn };
}
