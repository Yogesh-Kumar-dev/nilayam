import { beforeEach, describe, expect, it } from 'vitest';

import { saveIssue } from '@/features/health/issues';
import { contacts } from '@/features/household/schema';
import type { Allergen, Diet } from '@/features/meals/constants';
import { mealKey, type Meal } from '@/features/meals/plan/fill';
import { getWeek, planWeek, saveMeal } from '@/features/meals/plan/plans';
import { updateSlot } from '@/features/meals/plan/slots';
import { saveLike, saveNever } from '@/features/meals/preferences';
import { eaterAnswers, eaters } from '@/features/meals/schema';
import { seedMeals } from '@/features/meals/seed';
import {
  agreedOn,
  forPlan,
  getEater,
  getNotes,
  getTable,
  getTurn,
  goalFor,
  saveAnswer,
  saveEater,
} from '@/features/meals/table';
import { eq } from 'drizzle-orm';

import { createTestDb } from './db';

const WEEK = '2026-12-28';
const curry = (id: string) => ({ kind: 'curry' as const, id });
const dish = (id: string) => ({ kind: 'dish' as const, id });
const onRice = (id: string, extraIds: string[] = []): Meal => ({
  dishIds: ['rice'],
  mainId: id,
  extraIds,
});

let db: ReturnType<typeof createTestDb>;
const table = (diet: Diet = 'nonveg') => getTable(db, diet);
const like = (...ids: string[]) => ids.forEach((id) => saveLike(db, 'lunch', curry(id), ['rice']));

/** Someone in the family who eats at home. */
function add(name: string, diet: Diet = 'nonveg', allergens: Allergen[] = []) {
  const { id } = db
    .insert(contacts)
    .values({ group: 'people', name, family: 'kin' })
    .returning({ id: contacts.id })
    .get();
  saveEater(db, id, { atHome: true, away: false, diet, allergens });
  return id;
}
const names = () => table().eaters.map((e) => e.name);

beforeEach(() => {
  db = createTestDb();
  seedMeals(db);
});

describe('who eats at home', () => {
  it('is just you until someone is added', () => {
    like('rajma');
    expect(names()).toEqual(['You']);
    expect(getNotes(table(), onRice('rajma'), 'lunch').eats).toBeNull();
    expect(forPlan(table()).lunch.map((c) => c.id)).toEqual(['rajma']);
  });

  it('leaves out who is away, lives elsewhere or has passed away', () => {
    const diya = add('Diya', 'egg', ['peanut']);
    expect(names()).toEqual(['You', 'Diya']);
    const saved = { diet: 'egg' as const, allergens: ['peanut' as const] };
    saveEater(db, diya, { atHome: true, away: true, ...saved });
    expect(names()).toEqual(['You']);
    saveEater(db, diya, { atHome: false, away: false, ...saved });
    expect(names()).toEqual(['You']);
    // What was said about her is kept for when she is back.
    expect(getEater(db, diya)).toEqual({ atHome: false, away: false, ...saved });
    saveEater(db, diya, { atHome: true, away: false, ...saved });
    db.update(contacts).set({ passed: true }).where(eq(contacts.id, diya)).run();
    expect(names()).toEqual(['You']);
  });

  it('forgets the answers of someone who is removed', () => {
    const diya = add('Diya');
    saveAnswer(db, diya, curry('rajma'), true);
    db.delete(contacts).where(eq(contacts.id, diya)).run();
    expect(db.select().from(eaters).all()).toEqual([]);
    expect(db.select().from(eaterAnswers).all()).toEqual([]);
  });
});

describe('a turn', () => {
  it('shows every dish, starting with yours, even one you swiped away', () => {
    like('rajma', 'dal-tadka');
    saveNever(db, 'lunch', curry('bendakaya-fry'));
    add('Arjun');
    const t = table();
    const turn = getTurn(db, t, t.eaters[1], 'lunch');
    expect(turn.hidden).toBe(0);
    expect(new Set(turn.left.slice(0, 2).map((c) => c.id))).toEqual(
      new Set(['rajma', 'dal-tadka']),
    );
    expect(turn.left.length).toBe(turn.all.length);
  });

  it('asks about a curry once for lunch and dinner', () => {
    const arjun = add('Arjun');
    saveAnswer(db, arjun, curry('rajma'), false);
    const t = table();
    for (const meal of ['lunch', 'dinner'] as const) {
      expect(getTurn(db, t, t.eaters[1], meal).left.some((c) => c.id === 'rajma')).toBe(false);
    }
    saveAnswer(db, arjun, curry('rajma'), null);
    expect(
      getTurn(db, table(), table().eaters[1], 'lunch').left.some((c) => c.id === 'rajma'),
    ).toBe(true);
  });

  it('never asks about what someone can’t have, and keeps it for the others', () => {
    add('Diya', 'veg', ['dairy']);
    like('palak-paneer', 'kodi-kura');
    const t = table();
    const turn = getTurn(db, t, t.eaters[1], 'lunch');
    expect(turn.hidden).toBeGreaterThan(1);
    expect(turn.all.some((c) => c.id === 'palak-paneer' || c.id === 'kodi-kura')).toBe(false);
    expect(t.cards.lunch.map((c) => c.id).sort()).toEqual(['kodi-kura', 'palak-paneer']);
  });
});

describe('planning for everyone', () => {
  it('uses what everyone eats first, then takes turns', () => {
    const [anitha, arjun] = [add('Anitha'), add('Arjun')];
    const agreed = ['rajma', 'dal-tadka', 'tomato-pappu'];
    const notAnitha = ['gutti-vankaya', 'bendakaya-fry'];
    const notArjun = ['palak-paneer', 'dondakaya-fry'];
    like(...agreed, ...notAnitha, ...notArjun);
    for (const id of [...agreed, ...notAnitha, ...notArjun]) {
      saveAnswer(db, anitha, curry(id), !notAnitha.includes(id));
      saveAnswer(db, arjun, curry(id), !notArjun.includes(id));
    }
    expect(
      agreedOn(table().cards.lunch)
        .map((c) => c.id)
        .sort(),
    ).toEqual([...agreed].sort());

    // Dinner shares its curries with lunch, so leave it out of this one.
    updateSlot(db, 'dinner', { enabled: false });
    planWeek(db, WEEK, 'nonveg', () => 0.5);
    const lunches = getWeek(db, WEEK, 'nonveg')
      .places.filter((p) => p.slotId === 'lunch')
      .map((p) => p.meal?.mainId ?? '');
    expect(new Set(lunches).size).toBe(7);
    expect(new Set(lunches.slice(0, 3))).toEqual(new Set(agreed));
    const missing = lunches.slice(3).map((id) => (notAnitha.includes(id) ? 'Anitha' : 'Arjun'));
    expect(missing[0]).not.toBe(missing[1]);
    expect(missing[2]).not.toBe(missing[3]);
  });

  it('doesn’t plan what two people dislike, but offers it for a swap', () => {
    const others = [add('Anitha'), add('Arjun')];
    like('rajma', 'gutti-vankaya');
    others.forEach((id) => saveAnswer(db, id, curry('gutti-vankaya'), false));
    expect(forPlan(table()).lunch.map((c) => c.id)).toEqual(['rajma']);
    expect(table().cards.lunch.map((c) => c.id)).toEqual(['rajma', 'gutti-vankaya']);
  });

  it('still fills the week when nothing suits most people', () => {
    const others = [add('Anitha'), add('Arjun')];
    like('gutti-vankaya');
    others.forEach((id) => saveAnswer(db, id, curry('gutti-vankaya'), false));
    expect(forPlan(table()).lunch.map((c) => c.id)).toEqual(['gutti-vankaya']);
  });

  it('keeps a planned meal that only suits someone else', () => {
    const arjun = add('Arjun');
    like('rajma');
    planWeek(db, WEEK, 'nonveg', () => 0.5);
    saveMeal(db, { week: WEEK, weekday: 0, slotId: 'lunch', meal: onRice('rajma'), scope: 'week' });
    saveNever(db, 'lunch', curry('rajma'));
    const first = () =>
      getWeek(db, WEEK, 'nonveg').places.find((p) => p.weekday === 0 && p.slotId === 'lunch')?.meal;
    expect(first()).toBeNull();
    saveAnswer(db, arjun, curry('rajma'), true);
    expect(mealKey(first() as Meal)).toBe('curry:rajma');
  });

  it('leaves a meal empty until you have picked something for it', () => {
    saveAnswer(db, add('Arjun'), curry('rajma'), true);
    expect(table().cards.lunch).toEqual([]);
    like('dal-tadka');
    expect(
      table()
        .cards.lunch.map((c) => c.id)
        .sort(),
    ).toEqual(['dal-tadka', 'rajma']);
  });

  it('asks for more picks when more people have to agree', () => {
    expect([1, 2, 3, 4, 6].map((n) => goalFor(n, 'lunch'))).toEqual([7, 10, 12, 15, 15]);
    expect(goalFor(4, 'snack')).toBe(7);
  });
});

describe('notes for the cook', () => {
  it('says who eats it, who doesn’t and who is allergic', () => {
    const anitha = add('Anitha', 'veg');
    const arjun = add('Arjun');
    add('Diya', 'nonveg', ['dairy']);
    like('palak-paneer', 'kodi-kura');
    saveAnswer(db, anitha, curry('palak-paneer'), true);
    saveAnswer(db, arjun, curry('palak-paneer'), false);
    expect(getNotes(table(), onRice('palak-paneer'), 'lunch')).toEqual({
      eats: 'You and Anitha',
      allergies: ['Diya is allergic to dairy'],
      others: ['Not for Arjun'],
      notFor: ['Arjun'],
    });
    expect(getNotes(table(), onRice('kodi-kura'), 'lunch').others).toEqual([
      'Anitha eats only veg',
    ]);
  });

  it('notices an allergy to something on the side', () => {
    add('Diya', 'nonveg', ['dairy']);
    like('rajma');
    expect(getNotes(table(), onRice('rajma'), 'lunch').allergies).toEqual([]);
    expect(getNotes(table(), onRice('rajma', ['curd']), 'lunch').allergies).toEqual([
      'Diya is allergic to dairy',
    ]);
  });

  it('counts what you avoid yourself, without calling it an allergy', () => {
    const arjun = add('Arjun');
    saveIssue(db, {
      name: 'Something',
      kind: 'long',
      startedOn: null,
      endedOn: null,
      note: '',
      avoidAction: 'hide',
      avoids: ['dairy'],
    });
    like('palak-paneer', 'rajma');
    saveAnswer(db, arjun, curry('palak-paneer'), true);
    expect(
      table()
        .cards.lunch.map((c) => c.id)
        .sort(),
    ).toEqual(['palak-paneer', 'rajma']);
    expect(getNotes(table(), onRice('palak-paneer'), 'lunch')).toMatchObject({
      eats: 'Arjun',
      allergies: ['You avoid dairy'],
    });
  });

  it('says nothing about who likes a snack', () => {
    add('Arjun');
    const samosa: Meal = { dishIds: [dish('samosa').id], mainId: null, extraIds: [] };
    expect(getNotes(table(), samosa, 'snack')).toMatchObject({ eats: null, others: [] });
  });
});
