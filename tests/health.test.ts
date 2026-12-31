import { readMigrationFiles } from 'drizzle-orm/migrator';
import { drizzle } from 'drizzle-orm/sql-js';
import initSqlJs from 'sql.js';
import { beforeEach, describe, expect, it } from 'vitest';

import { deleteIssue, getAvoidedFoods, getIssues, saveIssue, type IssueInput } from '@/features/health/issues';
import { describeCourse, describeIssue, describeMedicine, lastDay } from '@/features/health/labels';
import {
  deleteMedicine,
  getDoses,
  getMedicines,
  saveMedicine,
  markDose,
  undoDose,
  type MedicineInput,
} from '@/features/health/medicines';
import { warningText } from '@/features/meals/labels';
import { fillGaps, getWeek, planWeek } from '@/features/meals/plan/plans';
import { getDeck, getPicks, saveLike } from '@/features/meals/preferences';
import { dishes, pairings } from '@/features/meals/schema';
import { seedMeals } from '@/features/meals/seed';
import { DEEP_FRIED } from '@/features/meals/seed/deep-fried';
import { getSuitability } from '@/features/meals/suitability';
import { addMonths, daysBetween, formatMonth } from '@/shared/lib/dates';

import { createTestDb } from './db';

const WED = '2026-12-30';
const THU = '2026-12-31';
const issue = (o: Partial<IssueInput> = {}): IssueInput => ({
  name: 'Fever',
  kind: 'short',
  startedOn: '2026-12-28',
  endedOn: null,
  note: '',
  avoidAction: 'hide',
  avoids: [],
  ...o,
});
const medicine = (o: Partial<MedicineInput> = {}): MedicineInput => ({
  name: 'Medicine A',
  dose: '1 tablet',
  issueId: null,
  food: 'any',
  startsOn: WED,
  endsOn: null,
  daysMask: 127,
  remind: true,
  times: [510, 1230],
  ...o,
});

let db: ReturnType<typeof createTestDb>;
beforeEach(() => {
  db = createTestDb();
  seedMeals(db);
});

describe('issues', () => {
  it('are saved, changed and described', () => {
    const id = saveIssue(db, issue({ name: ' Fever ', avoids: ['dairy', 'peanut'] }));
    expect(getIssues(db)).toMatchObject([{ name: 'Fever', avoids: ['peanut', 'dairy'] }]);
    expect(describeIssue(getIssues(db)[0], WED)).toBe('Started 28 December, day 3');
    saveIssue(db, issue({ endedOn: WED, avoids: ['egg'] }), id);
    expect(getIssues(db)).toHaveLength(1);
    expect(getIssues(db)[0].avoids).toEqual(['egg']);
    expect(describeIssue(getIssues(db)[0], WED)).toBe('28 December to 30 December');
    const long = { ...getIssues(db)[0], endedOn: null, kind: 'long' as const };
    expect(describeIssue({ ...long, startedOn: '2024-03-12' }, WED)).toBe('Since 12 March 2024');
    expect(describeIssue({ ...long, startedOn: null }, WED)).toBe('Start date not known');
  });

  it('reject an empty name or an end before the start', () => {
    expect(() => saveIssue(db, issue({ name: '  ' }))).toThrow();
    expect(() => saveIssue(db, issue({ endedOn: '2026-12-01' }))).toThrow();
    expect(getIssues(db)).toHaveLength(0);
  });

  it('only count while you have them, and leaving out wins over a warning', () => {
    saveIssue(db, issue({ avoids: ['dairy', 'egg'], avoidAction: 'warn' }));
    const id = saveIssue(db, issue({ avoids: ['dairy'] }));
    expect(getAvoidedFoods(db)).toEqual({ hide: new Set(['dairy']), warn: new Set(['egg']) });
    saveIssue(db, issue({ avoids: ['dairy'], endedOn: WED }), id);
    expect(getAvoidedFoods(db)).toEqual({ hide: new Set(), warn: new Set(['dairy', 'egg']) });
  });
});

describe('doses', () => {
  const open = (day: string) => getDoses(db, day).filter((d) => d.takenAt === null);

  it('follow the course and the days of the week', () => {
    saveMedicine(db, medicine({ endsOn: lastDay(WED, 2) }));
    saveMedicine(db, medicine({ name: 'Weekly', daysMask: 1 << 6, times: [600] }));
    expect(open('2026-12-29')).toHaveLength(0);
    expect(open(WED).map((d) => d.minuteOfDay)).toEqual([510, 1230]);
    expect(open(THU)).toHaveLength(2);
    expect(open('2027-01-01')).toHaveLength(0);
    expect(open('2027-01-03').map((d) => d.name)).toEqual(['Weekly']);
  });

  it('are ticked off once a day and can be undone', () => {
    saveMedicine(db, medicine());
    const [first] = getDoses(db, WED);
    markDose(db, WED, first, 515);
    markDose(db, WED, first, 700);
    expect(getDoses(db, WED).map((d) => d.takenAt)).toEqual([515, null]);
    expect(open(THU)).toHaveLength(2);
    undoDose(db, WED, first);
    expect(open(WED)).toHaveLength(2);
  });

  it('keep what was taken when the medicine changes or stops', () => {
    const id = saveMedicine(db, medicine());
    markDose(db, WED, getDoses(db, WED)[0], 515);
    saveMedicine(db, medicine({ dose: '2 tablets', times: [540, 1230] }), id);
    expect(getDoses(db, WED).map((d) => [d.minuteOfDay, d.dose, d.takenAt])).toEqual([
      [510, '1 tablet', 515],
      [540, '2 tablets', null],
      [1230, '2 tablets', null],
    ]);
    saveMedicine(db, medicine({ endsOn: '2026-12-29' }), id);
    expect(getDoses(db, WED).map((d) => d.takenAt)).toEqual([515]);
    deleteMedicine(db, id);
    expect(getDoses(db, WED)).toEqual([]);
  });

  it('stay when their issue is deleted', () => {
    const issueId = saveIssue(db, issue());
    saveMedicine(db, medicine({ issueId }));
    expect(getMedicines(db)[0].issueName).toBe('Fever');
    deleteIssue(db, issueId);
    expect(getMedicines(db)).toMatchObject([{ issueId: null, issueName: null }]);
  });

  it('can be skipped, and the first answer stands', () => {
    saveMedicine(db, medicine());
    const [first] = getDoses(db, WED);
    markDose(db, WED, first, 515, 'skipped');
    markDose(db, WED, first, 520, 'taken');
    expect(getDoses(db, WED)[0]).toMatchObject({ outcome: 'skipped', takenAt: 515 });
  });

  it('need a time', () => {
    expect(() => saveMedicine(db, medicine({ times: [] }))).toThrow();
  });

  it('are described in plain words', () => {
    saveMedicine(db, medicine({ food: 'after', daysMask: 0b101, endsOn: THU }));
    const [m] = getMedicines(db);
    expect(describeMedicine(m)).toBe('1 tablet after food, 8:30 am and 8:30 pm on Mon and Wed');
    expect([WED, THU, '2027-01-01', '2026-12-29'].map((d) => describeCourse(m, d))).toEqual([
      '2 days left',
      'Last day',
      'Ended 31 December 2026',
      'Starts 30 December',
    ]);
    expect([daysBetween(WED, '2027-03-01'), addMonths(WED, 2), formatMonth(WED)]).toEqual([61, '2027-02-01', 'December 2026']);
  });
});

describe('foods to avoid in meals', () => {
  const idli = { kind: 'dish', id: 'idli' } as const;
  const rajma = { kind: 'curry', id: 'rajma' } as const;
  const W1 = '2026-12-28';
  const lunches = () => getWeek(db, W1, 'nonveg').places.filter((p) => p.slotId === 'lunch').map((p) => p.meal);
  const breakfast = () => getWeek(db, W1, 'nonveg').places.find((p) => p.slotId === 'breakfast')?.meal;

  it('mark only dishes that exist', () => {
    const known = new Set([...db.select().from(dishes).all(), ...db.select().from(pairings).all()].map((r) => r.id));
    expect([...DEEP_FRIED].filter((id) => !known.has(id))).toEqual([]);
    expect(db.select().from(dishes).all().filter((d) => d.isDeepFried).length).toBeGreaterThan(5);
  });

  it('leave the deck, along with sides that have them', () => {
    saveIssue(db, issue({ avoids: ['peanut', 'deep_fried'] }));
    const cards = getDeck(db, 'breakfast', 'nonveg');
    expect(cards.some((c) => c.id === 'poha' || c.id === 'puri')).toBe(false);
    expect(cards.find((c) => c.id === 'idli')?.options.map((o) => o.id)).not.toContain('palli-chutney');
  });

  it('leave a curry with the base that still fits', () => {
    saveLike(db, 'lunch', rajma, ['roti']);
    planWeek(db, W1, 'nonveg');
    saveIssue(db, issue({ avoids: ['gluten'] }));
    const [pick] = getPicks(db, 'nonveg').lunch;
    expect(pick.options).toEqual([{ id: 'rice', name: 'అన్నం', other: 'Rice', isDefault: true }]);
    expect(lunches().every((m) => m === null)).toBe(true);
    fillGaps(db, W1, 'nonveg');
    expect(lunches().every((m) => m?.dishIds.join() === 'rice')).toBe(true);
  });

  it('drop out of a plan and return once the issue is over', () => {
    saveLike(db, 'breakfast', idli, ['palli-chutney']);
    planWeek(db, W1, 'nonveg', () => 0);
    expect(breakfast()?.extraIds).toEqual(['palli-chutney']);
    const id = saveIssue(db, issue({ avoids: ['peanut'] }));
    expect(breakfast()).toMatchObject({ dishIds: ['idli'], extraIds: [] });
    saveIssue(db, issue({ avoids: ['peanut'], endedOn: WED }), id);
    expect(breakfast()?.extraIds).toEqual(['palli-chutney']);
  });

  it('stay with a warning when asked to', () => {
    saveIssue(db, issue({ avoids: ['peanut', 'deep_fried'], avoidAction: 'warn' }));
    expect(getDeck(db, 'breakfast', 'nonveg').some((c) => c.id === 'puri')).toBe(true);
    const { warnings } = getSuitability(db, 'nonveg');
    const text = (dishIds: string[], extraIds: string[]) => warningText(warnings({ dishIds, mainId: null, extraIds }));
    expect(text(['idli'], ['palli-chutney'])).toBe('Usually has peanuts');
    expect(text(['puri'], ['palli-chutney'])).toBe('Usually has peanuts and is deep fried');
    expect(text(['idli'], ['sambar'])).toBeNull();
  });
});

describe('updating an installed app', () => {
  it('keeps likes and plans through the new migration', async () => {
    const SQL = await initSqlJs();
    const client = new SQL.Database();
    client.run('PRAGMA foreign_keys = ON');
    const migrations = readMigrationFiles({ migrationsFolder: 'drizzle' }).map((m) => m.sql);
    const apply = (statements: string[]) => statements.forEach((statement) => client.run(statement));
    migrations.slice(0, 2).forEach(apply);
    client.run("insert into dishes (id, name, about, prep_minutes, diet, is_base) values ('puri', 'Old', '', 1, 'veg', 0)");
    client.run("insert into dish_preferences (dish_id, meal_type, status) values ('puri', 'breakfast', 'liked')");
    client.run("insert into app_meta values ('meals.catalogue_version', '1')");
    migrations.slice(2).forEach(apply);
    const old = drizzle(client);
    expect(seedMeals(old)).toBe(true);
    expect(getPicks(old, 'nonveg').breakfast.map((c) => c.other)).toEqual(['Puri']);
    expect(old.select().from(dishes).all().find((d) => d.id === 'puri')?.isDeepFried).toBe(true);
  });
});
