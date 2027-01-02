import { beforeEach, describe, expect, it } from 'vitest';

import { saveIssue } from '@/features/health/issues';
import { contacts } from '@/features/household/schema';
import type { Diet } from '@/features/meals/constants';
import { mealFromCard, mealKey, type Meal } from '@/features/meals/plan/fill';
import {
  getBaseExtras,
  getEveryCard,
  getEverySide,
  getMealCards,
  setCooked,
} from '@/features/meals/queries';
import { appMeta } from '@/shared/db/schema';
import {
  fillGaps,
  getBetterMeals,
  getWeek,
  isLeft,
  leaveAsIs,
  planWeek,
  saveChoice,
  suitEveryone,
} from '@/features/meals/plan/plans';
import { updateSlot } from '@/features/meals/plan/slots';
import { getPicks, saveLike, saveNever } from '@/features/meals/preferences';
import { eaterAnswers, eaters, eaterSides } from '@/features/meals/schema';
import { seedMeals } from '@/features/meals/seed';
import {
  agreedOn,
  avoidLines,
  changeAnswer,
  forPlan,
  getEater,
  getNotes,
  getTable,
  getTurn,
  getVisitors,
  goalFor,
  lastAlongOf,
  saveAnswer,
  saveEater,
  setAnswerReason,
  setHome,
} from '@/features/meals/table';
import { setTiffinAtNight } from '@/features/meals/tiffin';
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
function add(name: string, diet: Diet = 'nonveg', allergens: string[] = [], tiffinAtNight = false) {
  const { id } = db
    .insert(contacts)
    .values({ group: 'people', name, family: 'kin' })
    .returning({ id: contacts.id })
    .get();
  saveEater(db, id, { atHome: true, visits: false, away: false, tiffinAtNight, diet, allergens });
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
    const diya = add('Diya', 'egg', ['Peanuts']);
    expect(names()).toEqual(['You', 'Diya']);
    const saved = {
      visits: true,
      tiffinAtNight: false,
      diet: 'egg' as const,
      allergens: ['Peanuts'],
    };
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

describe('a meal with several dishes', () => {
  const both: Meal = { ...onRice('rajma'), more: [curry('bendakaya-fry')] };

  it('says what each person has of it', () => {
    like('rajma', 'bendakaya-fry');
    const arjun = add('Arjun');
    const diya = add('Diya');
    const anitha = add('Anitha');
    saveAnswer(db, arjun, curry('rajma'), true);
    saveAnswer(db, arjun, curry('bendakaya-fry'), false);
    saveAnswer(db, diya, curry('bendakaya-fry'), false, { reason: 'allergy' });
    saveAnswer(db, anitha, curry('rajma'), false);
    saveAnswer(db, anitha, curry('bendakaya-fry'), false);
    const nameOf = (id: string) =>
      getMealCards(db, 'lunch').find((c) => c.id === id)!.name.toLowerCase();
    expect(getNotes(table(), both, 'lunch')).toEqual({
      eats: 'You',
      others: [
        'Not for Anitha',
        `Arjun: only ${nameOf('rajma')}`,
        `Diya: no ${nameOf('bendakaya-fry')}`,
      ],
      allergies: [`Diya is allergic to ${nameOf('bendakaya-fry')}`],
      notFor: ['Anitha'],
    });
  });

  it('is fine for someone who eats one of them', () => {
    like('rajma', 'dal-tadka');
    updateSlot(db, 'dinner', { enabled: false });
    planWeek(db, WEEK, 'nonveg', () => 0.5);
    for (const who of [add('Arjun'), add('Diya')]) {
      saveAnswer(db, who, curry('rajma'), false);
      saveAnswer(db, who, curry('dal-tadka'), true);
    }
    const count = () => getBetterMeals(db, WEEK, 'nonveg').filter((b) => b.weekday === 0).length;
    const at = { week: WEEK, weekday: 0, slotId: 'lunch', scope: 'week' as const };
    saveChoice(db, at, { meal: onRice('rajma') });
    expect(count()).toBe(1);
    saveChoice(db, at, { meal: { ...onRice('rajma'), more: [curry('dal-tadka')] } });
    expect(count()).toBe(0);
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

  it('never asks a vegetarian about chicken, and keeps it for the others', () => {
    // What she is allergic to doesn’t take dishes away.
    add('Diya', 'veg', ['Milk']);
    like('palak-paneer', 'kodi-kura');
    const t = table();
    const turn = getTurn(db, t, t.eaters[1], 'lunch');
    expect(turn.hidden).toBeGreaterThan(1);
    expect(turn.all.some((c) => c.id === 'kodi-kura')).toBe(false);
    expect(turn.all.some((c) => c.id === 'palak-paneer')).toBe(true);
    expect(t.cards.lunch.map((c) => c.id).sort()).toEqual(['kodi-kura', 'palak-paneer']);
  });
});

describe('how someone has it', () => {
  it('remembers their sides, and starts from yours the first time', () => {
    const arjun = add('Arjun');
    saveLike(db, 'lunch', curry('rajma'), ['roti'], ['curd']);
    const chosen = () => {
      const t = table();
      const card = getTurn(db, t, t.eaters[1], 'lunch').all.find((c) => c.id === 'rajma')!;
      return [...card.options, ...card.along].filter((o) => o.isDefault).map((o) => o.id);
    };
    expect(chosen()).toEqual(['roti', 'curd']);
    saveAnswer(db, arjun, curry('rajma'), true, { sides: ['rice', 'rasam', 'avakaya'] });
    expect(chosen()).toEqual(['rice', 'rasam', 'avakaya']);
    expect(lastAlongOf(table().eaters[1])).toEqual(['rasam', 'avakaya']);
    // Yours stays yours on the plate.
    expect(mealFromCard(table().cards.lunch[0])).toEqual({
      dishIds: ['roti'],
      mainId: 'rajma',
      extraIds: ['curd'],
    });
    saveAnswer(db, arjun, curry('rajma'), null);
    expect(db.select().from(eaterSides).all()).toEqual([]);
  });

  it('can be changed from a list, and back again with nothing lost', () => {
    const anitha = add('Anitha');
    const eater = () => table().eaters[1];
    const card = () => getTurn(db, table(), eater(), 'lunch').all.find((c) => c.id === 'rajma')!;
    const said = () => eater().answers.get('curry:rajma');
    saveAnswer(db, anitha, curry('rajma'), true, { sides: ['roti', 'curd'] });
    const liked = said();
    changeAnswer(db, anitha, card(), false, liked);
    expect(said()).toMatchObject({ eats: false, reason: null });
    changeAnswer(db, anitha, card(), true, liked);
    expect([...said()!.sides].sort()).toEqual(['curd', 'roti']);

    saveAnswer(db, anitha, curry('rajma'), false, { reason: 'allergy' });
    const allergic = said();
    changeAnswer(db, anitha, card(), true, allergic);
    expect([...said()!.sides]).toEqual(['rice']);
    changeAnswer(db, anitha, card(), false, allergic);
    expect(said()).toMatchObject({ eats: false, reason: 'allergy' });
  });

  it('comes their way when only they eat it', () => {
    const arjun = add('Arjun');
    like('dal-tadka');
    saveAnswer(db, arjun, curry('rajma'), true, { sides: ['roti', 'curd'] });
    const rajma = table().cards.lunch.find((c) => c.id === 'rajma')!;
    expect(mealFromCard(rajma)).toMatchObject({ dishIds: ['roti'], extraIds: ['curd'] });
  });

  it('says so when they are allergic to the dish itself', () => {
    const arjun = add('Arjun');
    like('rajma');
    saveAnswer(db, arjun, curry('rajma'), false);
    setAnswerReason(db, arjun, curry('rajma'), 'allergy');
    expect(getNotes(table(), onRice('rajma'), 'lunch')).toMatchObject({
      allergies: ['Arjun is allergic to this dish'],
      others: [],
    });
  });

  it('asks again about one kept for later once its time is up', () => {
    const arjun = add('Arjun');
    saveAnswer(db, arjun, curry('rajma'), false, { reason: 'later' });
    expect(table().eaters[1].answers.size).toBe(1);
    db.update(eaterAnswers)
      .set({ updatedAt: Math.floor(Date.now() / 1000) - 29 * 86_400 })
      .run();
    expect(table().eaters[1].answers.size).toBe(0);
  });
});

describe('breakfast dishes at night', () => {
  const nanna = () => add('Nanna', 'nonveg', [], true);
  const dinner = () => {
    const t = table();
    return getTurn(db, t, t.eaters[1], 'dinner');
  };
  const likeAt = (meal: 'breakfast' | 'dinner', ...refs: ReturnType<typeof dish>[]) =>
    refs.forEach((ref) => saveLike(db, meal, ref, []));

  it('shows only those to whoever has them, and asks once', () => {
    const id = nanna();
    expect(dinner().all.some((c) => c.id === 'idli')).toBe(true);
    expect(dinner().all.some((c) => c.kind === 'curry' || c.id === 'lemon-rice')).toBe(false);
    const before = dinner().left.length;
    saveAnswer(db, id, dish('idli'), true);
    expect(dinner().left).toHaveLength(before - 1);
    const t = table();
    expect(getTurn(db, t, t.eaters[1], 'lunch').all.some((c) => c.kind === 'curry')).toBe(true);
  });

  it('leaves dinner to the others, with a reminder', () => {
    nanna();
    saveLike(db, 'dinner', curry('rajma'), ['rice']);
    const [rajma] = table().cards.dinner;
    expect(rajma).toMatchObject({ id: 'rajma', against: [], unsure: 0 });
    expect(getNotes(table(), onRice('rajma'), 'dinner')).toMatchObject({
      eats: 'You',
      others: ['Nanna has tiffin'],
    });
    expect(getNotes(table(), onRice('rajma'), 'lunch').others).toEqual([]);
  });

  it('plans dinner from what the others eat when it is you', () => {
    const arjun = add('Arjun');
    setTiffinAtNight(db, true);
    likeAt('breakfast', dish('idli'));
    saveAnswer(db, arjun, curry('rajma'), true);
    expect(forPlan(table()).dinner.map((c) => c.id)).toEqual(['rajma']);
    expect(getNotes(table(), onRice('rajma'), 'dinner').others).toEqual(['You have tiffin']);
  });

  it('plans tiffins when everyone has them, never twice in a day', () => {
    const id = nanna();
    setTiffinAtNight(db, true);
    likeAt('breakfast', dish('idli'), dish('upma'), dish('pesarattu'));
    saveLike(db, 'dinner', curry('rajma'), ['rice']);
    ['idli', 'upma', 'pesarattu'].forEach((d) => saveAnswer(db, id, dish(d), true));
    planWeek(db, WEEK, 'nonveg', () => 0.5);
    const { places } = getWeek(db, WEEK, 'nonveg');
    for (let day = 0; day < 7; day++) {
      const [morning, night] = ['breakfast', 'dinner'].map(
        (slot) => places.find((p) => p.weekday === day && p.slotId === slot)?.meal?.dishIds[0],
      );
      expect(['idli', 'upma', 'pesarattu']).toContain(night);
      expect(night).not.toBe(morning);
    }
    // Turning it off brings your own dinners back.
    setTiffinAtNight(db, false);
    expect(getPicks(db, 'nonveg').dinner.map((c) => c.id)).toEqual(['rajma']);
  });

  it('counts a breakfast you like when it is swapped in for dinner', () => {
    add('Arjun');
    likeAt('breakfast', dish('upma'));
    const upma: Meal = { dishIds: ['upma'], mainId: null, extraIds: [] };
    expect(getNotes(table(), upma, 'dinner').eats).toBe('You');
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
    saveChoice(
      db,
      { week: WEEK, weekday: 0, slotId: 'lunch', scope: 'week' },
      { meal: onRice('rajma') },
    );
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

  it('puts right a week filled before the others answered, and only what needs it', () => {
    const others = [add('Anitha'), add('Arjun'), add('Diya')];
    const ids = ['rajma', 'dal-tadka', 'tomato-pappu', 'gutti-vankaya', 'palak-paneer', 'chole'];
    const all = [...ids, 'potato-curry', 'carrot-curry', 'sambar'];
    like(...all);
    updateSlot(db, 'dinner', { enabled: false });
    planWeek(db, WEEK, 'nonveg', () => 0.5);
    const lunches = () =>
      getWeek(db, WEEK, 'nonveg')
        .places.filter((p) => p.slotId === 'lunch')
        .map((p) => p.meal?.mainId ?? '');
    const before = lunches();
    expect(getBetterMeals(db, WEEK, 'nonveg')).toEqual([]);

    const disliked = before.slice(0, 2);
    others.forEach((who) =>
      all.forEach((id) => saveAnswer(db, who, curry(id), !disliked.includes(id))),
    );
    expect(getBetterMeals(db, WEEK, 'nonveg')).toHaveLength(2);
    expect(lunches()).toEqual(before);
    suitEveryone(db, WEEK, getBetterMeals(db, WEEK, 'nonveg'));
    expect(lunches().slice(2)).toEqual(before.slice(2));
    expect(lunches().some((id) => disliked.includes(id))).toBe(false);
    expect(new Set(lunches()).size).toBe(7);
    expect(getBetterMeals(db, WEEK, 'nonveg')).toEqual([]);
  });

  it('asks for more picks when more people have to agree', () => {
    expect([1, 2, 3, 4, 6].map((n) => goalFor(n, 'lunch'))).toEqual([7, 10, 12, 15, 15]);
    expect(goalFor(4, 'snack')).toBe(7);
  });
});

describe('what the cook makes', () => {
  it('leaves everything while it is off, and comes back as it was', () => {
    const arjun = add('Arjun');
    like('rajma', 'dal-tadka');
    saveAnswer(db, arjun, curry('rajma'), true);
    planWeek(db, WEEK, 'nonveg', () => 0.5);
    saveChoice(
      db,
      { week: WEEK, weekday: 0, slotId: 'lunch', scope: 'week' },
      { meal: onRice('rajma') },
    );
    const seen = () => {
      const t = table();
      const has = (cards: readonly { id: string }[]) => cards.some((c) => c.id === 'rajma');
      return [
        has(getMealCards(db, 'lunch')),
        has(getPicks(db, 'nonveg').lunch),
        has(t.cards.lunch),
        has(getTurn(db, t, t.eaters[1], 'lunch').all),
        getWeek(db, WEEK, 'nonveg').places.some((p) => p.meal?.mainId === 'rajma'),
      ];
    };
    expect(seen()).toEqual([true, true, true, true, true]);

    setCooked(db, 'rajma', false);
    setCooked(db, 'rajma', false);
    expect(seen()).toEqual([false, false, false, false, false]);
    expect(getEveryCard(db, 'lunch').some((c) => c.id === 'rajma')).toBe(true);
    fillGaps(db, WEEK, 'nonveg');
    expect(seen()[4]).toBe(false);

    // An update to the dishes doesn't turn it on again.
    db.update(appMeta).set({ value: '0' }).where(eq(appMeta.key, 'meals.catalogue_version')).run();
    seedMeals(db);
    expect(seen()[0]).toBe(false);

    setCooked(db, 'rajma', true);
    expect(seen().slice(0, 4)).toEqual([true, true, true, true]);
    expect(table().eaters[1].answers.has('curry:rajma')).toBe(true);
  });
});

describe('sides that aren’t made', () => {
  it('leave every card and plate, and the dish stays', () => {
    const arjun = add('Arjun');
    saveLike(db, 'lunch', curry('rajma'), ['rice'], ['curd', 'avakaya']);
    saveLike(db, 'breakfast', dish('idli'), ['coconut-chutney', 'karam-podi']);
    saveAnswer(db, arjun, curry('rajma'), true, { sides: ['rice', 'curd'] });
    planWeek(db, WEEK, 'nonveg', () => 0.5);
    const plate = (slot: string) =>
      getWeek(db, WEEK, 'nonveg').places.find((p) => p.weekday === 0 && p.slotId === slot)?.meal
        ?.extraIds;
    expect(plate('lunch')).toEqual(['curd', 'avakaya']);

    ['curd', 'karam-podi'].forEach((id) => setCooked(db, id, false));
    expect(plate('lunch')).toEqual(['avakaya']);
    expect(plate('breakfast')).toEqual(['coconut-chutney']);
    const idli = getMealCards(db, 'breakfast').find((c) => c.id === 'idli')!;
    expect(idli.options.some((o) => o.id === 'karam-podi')).toBe(false);
    expect(getBaseExtras(db).some((e) => e.id === 'curd')).toBe(false);
    expect([...table().eaters[1].answers.get('curry:rajma')!.sides]).toEqual(['rice']);

    ['curd', 'karam-podi'].forEach((id) => setCooked(db, id, true));
    expect(plate('lunch')).toEqual(['curd', 'avakaya']);
  });

  it('are listed apart from the curries, and sambar is one switch for both', () => {
    const ids = getEverySide(db).map((s) => s.id);
    expect(ids).toEqual(expect.arrayContaining(['palli-chutney', 'kandi-podi', 'appadam']));
    expect(ids).not.toContain('sambar');
    setCooked(db, 'sambar', false);
    expect(getMealCards(db, 'lunch').some((c) => c.id === 'sambar')).toBe(false);
    const idli = getMealCards(db, 'breakfast').find((c) => c.id === 'idli')!;
    expect(idli.options.some((o) => o.id === 'sambar')).toBe(false);
  });
});

describe('someone who comes and goes', () => {
  const NEXT = '2027-01-04';
  const lunches = (week = WEEK) =>
    getWeek(db, week, 'nonveg')
      .places.filter((p) => p.slotId === 'lunch')
      .map((p) => p.meal?.mainId ?? '');
  const all = ['rajma', 'dal-tadka', 'tomato-pappu', 'gutti-vankaya', 'palak-paneer', 'chole'];
  let arjun: number;
  let before: string[];
  /** Likes everything but the lunches of the first, fourth and last day. */
  const start = (visits: boolean) => {
    like(...all, 'potato-curry', 'carrot-curry', 'sambar', 'mudda-pappu');
    updateSlot(db, 'dinner', { enabled: false });
    planWeek(db, WEEK, 'nonveg', () => 0.5);
    before = lunches();
    arjun = add('Arjun');
    const eater = getEater(db, arjun)!;
    saveEater(db, arjun, { ...eater, visits, away: visits });
    const no = [before[0], before[3], before[6]];
    [...all, 'potato-curry', 'carrot-curry', 'sambar', 'mudda-pappu'].forEach((id) =>
      saveAnswer(db, arjun, curry(id), !no.includes(id)),
    );
  };
  const better = (week = WEEK, from = 3) => getBetterMeals(db, week, 'nonveg', from);

  it('is counted from today when home, for that week alone', () => {
    start(true);
    expect(getVisitors(db)).toMatchObject([{ name: 'Arjun', home: false }]);
    expect(better()).toEqual([]);
    setHome(db, arjun, true);
    expect(better().map((b) => [b.weekday, b.who, b.scope])).toEqual([
      [3, ['Arjun'], 'week'],
      [6, ['Arjun'], 'week'],
    ]);
    suitEveryone(db, WEEK, better());
    // Monday has been eaten, and next week is as it always was.
    expect(lunches().slice(0, 3)).toEqual(before.slice(0, 3));
    expect(lunches()[3]).not.toBe(before[3]);
    expect(lunches(NEXT)).toEqual(before);
  });

  it('changes the usual week for someone who lives here', () => {
    start(false);
    suitEveryone(db, WEEK, better());
    expect(lunches()[0]).toBe(before[0]);
    expect(lunches(NEXT)[3]).toBe(lunches()[3]);
    // The days already gone are put right from next week, and this one keeps them.
    suitEveryone(db, NEXT, better(NEXT, 0));
    expect(lunches(NEXT)[0]).not.toBe(before[0]);
    expect(lunches()[0]).toBe(before[0]);
  });

  it('can be left as it is, until something changes', () => {
    start(true);
    setHome(db, arjun, true);
    leaveAsIs(db, WEEK, better());
    expect(isLeft(db, WEEK, better())).toBe(true);
    saveAnswer(db, arjun, curry(before[4]), false);
    expect(isLeft(db, WEEK, better())).toBe(false);
  });
});

describe('notes for the cook', () => {
  it('says who eats it, who doesn’t and who is allergic', () => {
    const anitha = add('Anitha', 'veg');
    const arjun = add('Arjun');
    add('Diya');
    like('palak-paneer', 'kodi-kura');
    saveAnswer(db, anitha, curry('palak-paneer'), true);
    saveAnswer(db, arjun, curry('palak-paneer'), false);
    expect(getNotes(table(), onRice('palak-paneer'), 'lunch')).toEqual({
      eats: 'You and Anitha',
      allergies: [],
      others: ['Not for Arjun'],
      notFor: ['Arjun'],
    });
    expect(getNotes(table(), onRice('kodi-kura'), 'lunch').others).toEqual([
      'Anitha eats only veg',
    ]);
  });

  it('says what someone can’t have, without guessing which dishes have it', () => {
    const arjun = add('Arjun');
    add('Diya', 'nonveg', ['Milk', 'cashews']);
    saveIssue(db, {
      name: 'Something',
      kind: 'long',
      startedOn: null,
      endedOn: null,
      note: '',
      foods: ['Brinjal'],
    });
    like('palak-paneer', 'gutti-vankaya');
    saveAnswer(db, arjun, curry('palak-paneer'), true);
    expect(avoidLines(table())).toEqual([
      'You avoid brinjal',
      'Diya is allergic to milk and cashews',
    ]);
    expect(getNotes(table(), onRice('gutti-vankaya'), 'lunch').allergies).toEqual([]);
    expect(
      table()
        .cards.lunch.map((c) => c.id)
        .sort(),
    ).toEqual(['gutti-vankaya', 'palak-paneer']);
  });

  it('says nothing about who likes a snack', () => {
    add('Arjun');
    const samosa: Meal = { dishIds: [dish('samosa').id], mainId: null, extraIds: [] };
    expect(getNotes(table(), samosa, 'snack')).toMatchObject({ eats: null, others: [] });
  });
});
