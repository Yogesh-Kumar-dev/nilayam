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
import { getDeck, getPicks } from '@/features/meals/preferences';
import { getEater } from '@/features/meals/table';
import { seedMeals } from '@/features/meals/seed';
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
  foods: [],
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
    const id = saveIssue(db, issue({ name: ' Fever ', foods: ['Milk', ' garlic ', 'milk', ''] }));
    expect(getIssues(db)).toMatchObject([{ name: 'Fever', foods: ['Milk', 'garlic'] }]);
    expect(describeIssue(getIssues(db)[0], WED)).toBe('Started 28 December, day 3');
    saveIssue(db, issue({ endedOn: WED, foods: ['Egg'] }), id);
    expect(getIssues(db)).toHaveLength(1);
    expect(getIssues(db)[0].foods).toEqual(['Egg']);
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

  it('only count while you have them, and each food once', () => {
    saveIssue(db, issue({ foods: ['Brinjal', 'Curd'] }));
    const id = saveIssue(db, issue({ foods: ['brinjal', 'వంకాయ'] }));
    expect(getAvoidedFoods(db)).toEqual(['Brinjal', 'Curd', 'వంకాయ']);
    saveIssue(db, issue({ foods: ['వంకాయ'], endedOn: WED }), id);
    expect(getAvoidedFoods(db)).toEqual(['Brinjal', 'Curd']);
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
  it('never hide a dish, as nobody said what goes into it', () => {
    const before = getDeck(db, 'breakfast', 'nonveg').map((c) => c.id);
    saveIssue(db, issue({ foods: ['peanuts', 'puri', 'rice'] }));
    expect(getDeck(db, 'breakfast', 'nonveg').map((c) => c.id)).toEqual(before);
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
    migrations.slice(2, 23).forEach(apply);
    // Chosen when there was a list to choose from.
    client.run("insert into health_issues (id, name, kind, avoid_action) values (1, 'Rash', 'long', 'hide')");
    client.run("insert into issue_avoids values (1, 'tree_nut'), (1, 'deep_fried')");
    client.run("insert into contacts (id, name, \"group\", family) values (1, 'Diya', 'people', 'kin')");
    client.run("insert into eaters (contact_id, diet) values (1, 'veg')");
    client.run("insert into eater_allergens values (1, 'peanut')");
    migrations.slice(23).forEach(apply);
    const old = drizzle(client);
    expect(seedMeals(old)).toBe(true);
    expect(getPicks(old, 'nonveg').breakfast.map((c) => c.other)).toEqual(['Puri']);
    expect(getIssues(old)[0].foods.sort()).toEqual(['Deep-fried food', 'Tree nuts']);
    expect(getEater(old, 1)?.allergens).toEqual(['Peanuts']);
  });
});
