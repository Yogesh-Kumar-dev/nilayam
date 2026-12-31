import { beforeEach, describe, expect, it, vi } from 'vitest';

import { deleteThing, getDues, saveDue, saveThing } from '@/features/household/things';
import {
  deletePaper,
  getPages,
  getPapers,
  isOwn,
  savePaper,
  usualNames,
} from '@/features/papers/papers';
import { planReminders } from '@/features/reminders/plan';
import { timeOn } from '@/shared/lib/dates';

import { createTestDb } from './db';

vi.mock('@/shared/alarms/device', () => ({ isSupported: true }));

const page = (n: number) => ({ data: `big${n}`, thumb: `small${n}` });
const own = { thingId: null, issueId: null };
let db: ReturnType<typeof createTestDb>;
beforeEach(() => {
  db = createTestDb();
});

describe('papers', () => {
  it('list with a small first page and never a whole one', () => {
    const id = savePaper(db, { name: ' Aadhaar ', dueId: null, endsOn: null, ...own }, [
      page(1),
      page(2),
    ]);
    const [card] = getPapers(db, own);
    expect(card).toMatchObject({
      id,
      name: 'Aadhaar',
      thumb: 'small1',
      pages: 2,
      ends: null,
    });
    expect(JSON.stringify(card)).not.toContain('big');
    savePaper(db, { name: 'Aadhaar', dueId: null, endsOn: null, ...own }, [page(2)], id);
    expect(getPages(db, id)).toEqual([page(2)]);
    deletePaper(db, id);
    expect(getPages(db, id)).toEqual([]);
  });

  it('end with what they are for, and go with their thing', () => {
    const thingId = saveThing(
      db,
      { kind: 'vehicle', picture: 'car', name: 'Car', insideId: null },
      [],
      [],
    );
    saveDue(db, thingId, {
      name: 'Insurance',
      endsOn: '2027-01-12',
      everyMonths: 12,
      notices: 0,
      knock: false,
      note: '',
    });
    const id = savePaper(
      db,
      {
        name: 'Insurance',
        dueId: getDues(db, thingId)[0].id,
        endsOn: null,
        thingId,
        issueId: null,
      },
      [page(1)],
    );
    expect(getPapers(db, { thingId, issueId: null })[0].ends).toBe('2027-01-12');
    expect(getPapers(db, own)).toEqual([]);
    deleteThing(db, thingId);
    expect(getPages(db, id)).toEqual([]);
  });

  it('need a page', () => {
    expect(() => savePaper(db, { name: 'PAN', dueId: null, endsOn: null, ...own }, [])).toThrow();
  });

  it('remind without saying which one is ending', () => {
    savePaper(db, { name: 'Passport', dueId: null, endsOn: '2027-06-30', ...own }, [page(1)]);
    const plan = planReminders(db, timeOn('2027-01-01', 600));
    expect(plan.map((r) => r.title)).toEqual([
      'One of your papers ends in a month',
      'One of your papers ends today',
    ]);
    expect(JSON.stringify(plan)).not.toContain('Passport');
  });

  it('know whose they are', () => {
    expect(isOwn(own)).toBe(true);
    expect(usualNames('vehicle', null)).toContain('RC');
    expect(usualNames(null, 3)).toContain('Report');
    expect(usualNames(null, null)).toContain('Passport');
  });
});
