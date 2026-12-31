import { and, asc, count, eq, isNotNull, isNull } from 'drizzle-orm';

import { thingDues } from '@/features/household/schema';
import type { ThingKind } from '@/features/household/constants';
import type { SyncDb } from '@/shared/db/types';
import { daysBetween } from '@/shared/lib/dates';
import type { Page } from '@/shared/papers/types';

import { paperPages, papers } from './schema';

export type Paper = typeof papers.$inferSelect;
/** Whose it is. Neither means the person's own. */
export type Owner = { thingId: number | null; issueId: number | null };
export type PaperInput = Pick<Paper, 'name' | 'dueId' | 'endsOn'> & Owner;
/** For lists: the first page small, and never a whole page. */
export type PaperCard = Paper & {
  thumb: string;
  pages: number;
  ends: string | null;
};

export const isOwn = ({ thingId, issueId }: Owner) => thingId === null && issueId === null;

const belongsTo = ({ thingId, issueId }: Owner) =>
  thingId !== null
    ? eq(papers.thingId, thingId)
    : issueId !== null
      ? eq(papers.issueId, issueId)
      : and(isNull(papers.thingId), isNull(papers.issueId));

export function getPapers(db: SyncDb, owner: Owner): PaperCard[] {
  return db
    .select({ paper: papers, dueEnds: thingDues.endsOn })
    .from(papers)
    .leftJoin(thingDues, eq(thingDues.id, papers.dueId))
    .where(belongsTo(owner))
    .orderBy(asc(papers.id))
    .all()
    .map(({ paper, dueEnds }) => ({
      ...paper,
      ends: dueEnds ?? paper.endsOn,
      thumb:
        db
          .select({ thumb: paperPages.thumb })
          .from(paperPages)
          .where(eq(paperPages.paperId, paper.id))
          .orderBy(asc(paperPages.position))
          .limit(1)
          .get()?.thumb ?? '',
      pages:
        db.select({ n: count() }).from(paperPages).where(eq(paperPages.paperId, paper.id)).get()
          ?.n ?? 0,
    }));
}

export const getPaper = (db: SyncDb, id: number) =>
  db.select().from(papers).where(eq(papers.id, id)).get();
export const getPages = (db: SyncDb, paperId: number): Page[] =>
  db
    .select({ thumb: paperPages.thumb, data: paperPages.data })
    .from(paperPages)
    .where(eq(paperPages.paperId, paperId))
    .orderBy(asc(paperPages.position))
    .all();

export function savePaper(
  db: SyncDb,
  input: PaperInput,
  pages: readonly Page[],
  id?: number,
): number {
  if (pages.length === 0) throw new Error('A paper needs a page.');
  return db.transaction((tx) => {
    const values = { ...input, name: input.name.trim() };
    let paperId = id;
    if (paperId === undefined) {
      paperId = tx.insert(papers).values(values).returning({ id: papers.id }).get().id;
    } else {
      tx.update(papers).set(values).where(eq(papers.id, paperId)).run();
      tx.delete(paperPages).where(eq(paperPages.paperId, paperId)).run();
    }
    pages.forEach(({ thumb, data }, position) =>
      tx.insert(paperPages).values({ paperId, position, thumb, data }).run(),
    );
    return paperId;
  });
}

export const deletePaper = (db: SyncDb, id: number) =>
  db.delete(papers).where(eq(papers.id, id)).run();

/** The person's own papers that end some day, for reminders. */
export const getEnding = (db: SyncDb) =>
  db
    .select({ id: papers.id, endsOn: papers.endsOn })
    .from(papers)
    .where(and(isNull(papers.thingId), isNull(papers.issueId), isNotNull(papers.endsOn)))
    .all()
    .flatMap(({ id, endsOn }) => (endsOn ? [{ id, endsOn }] : []));

const SOON = 14;
export const endsSoon = (ends: string | null, today: string) =>
  ends !== null && daysBetween(today, ends) <= SOON;

const forThings: Record<ThingKind, string[]> = {
  vehicle: ['RC', 'Insurance', 'PUC', 'Bill'],
  home: ['Rent agreement', 'Sale deed', 'Property tax', 'Bill'],
  appliance: ['Bill', 'Warranty card', 'Manual'],
  gadget: ['Bill', 'Warranty card', 'Insurance'],
  other: ['Bill', 'Warranty card'],
};
const FOR_ISSUES = ['Report', 'Prescription', 'Scan', 'Bill'];
const OWN = ['Aadhaar', 'PAN', 'Passport', 'Licence', 'Voter ID'];

/** What it probably is, to save typing. */
export const usualNames = (kind: ThingKind | null, issueId: number | null) =>
  kind ? forThings[kind] : issueId !== null ? FOR_ISSUES : OWN;
