import { beforeEach, describe, expect, it } from 'vitest';

import { describeMeal, getNames } from '@/features/meals/plan/describe';
import { nextOpen } from '@/features/meals/plan/counts';
import { fillPlaces, mealKey, mealOfDishes, type Meal } from '@/features/meals/plan/fill';
import {
  copyLastWeek,
  fillGaps,
  getChanges,
  getWeek,
  isRepeating,
  planWeek,
  resetWeek,
  saveChoice,
  setKept,
  setRepeating,
  startEmpty,
} from '@/features/meals/plan/plans';
import { addSnackSlot, getSlots, removeSlot, updateSlot } from '@/features/meals/plan/slots';
import { getPicks, restoreNever, saveLike, saveNever } from '@/features/meals/preferences';
import { choicesAt, getTable } from '@/features/meals/table';
import { setTiffinAtNight } from '@/features/meals/tiffin';
import { weekPlans } from '@/features/meals/schema';
import { seedMeals } from '@/features/meals/seed';
import { addDays, formatTime, formatWeek, isMonday, mondayOf } from '@/shared/lib/dates';

import { createTestDb } from './db';

const W1 = '2026-12-28';
const W2 = '2027-01-04';
const W3 = '2027-01-11';
const WED = 2;
const curdRice: Meal = { dishIds: ['curd-rice'], mainId: null, extraIds: [] };

let db: ReturnType<typeof createTestDb>;
const steady = () => 0.5;
const like = (meal: 'breakfast' | 'snack', ids: string[], options: string[] = []) =>
  ids.forEach((id) => saveLike(db, meal, { kind: 'dish', id }, options));
const likeCurries = (meal: 'lunch' | 'dinner', ids: string[]) =>
  ids.forEach((id) => saveLike(db, meal, { kind: 'curry', id }, ['rice']));
const mealAt = (week: string, weekday: number, slotId: string) =>
  getWeek(db, week, 'nonveg').places.find((p) => p.weekday === weekday && p.slotId === slotId)
    ?.meal ?? null;
const lunches = (week: string) =>
  getWeek(db, week, 'nonveg')
    .places.filter((p) => p.slotId === 'lunch')
    .map((p) => p.meal && mealKey(p.meal));

beforeEach(() => {
  db = createTestDb();
  seedMeals(db);
});

describe('dates', () => {
  it('finds the week across a year end', () => {
    expect(mondayOf('2027-01-03')).toBe(W1);
    expect(mondayOf(W1)).toBe(W1);
    expect(addDays(W1, 7)).toBe(W2);
    expect(formatWeek(W1)).toBe('28 December to 3 January');
    expect(formatWeek(W2)).toBe('4 to 10 January');
    expect([isMonday(W1), isMonday('2026-12-30'), isMonday('2026-02-30')]).toEqual([true, false, false]);
    expect([0, 720, 795].map(formatTime)).toEqual(['12:00 am', '12:00 pm', '1:15 pm']);
  });
});

describe('filling a week', () => {
  it('has no repeats with seven picks', () => {
    likeCurries('lunch', ['rajma', 'dal-tadka', 'palak-paneer', 'gutti-vankaya', 'chole', 'kodi-kura', 'aloo-gobi']);
    planWeek(db, W1, 'nonveg');
    expect(new Set(lunches(W1)).size).toBe(7);
  });

  it('keeps repeats apart, also across the weekend, and changes the sides', () => {
    like('breakfast', ['idli', 'uttapam', 'masala-dosa', 'plain-dosa', 'upma'], ['coconut-chutney']);
    for (let run = 0; run < 20; run++) {
      planWeek(db, W1, 'nonveg');
      const meals = [0, 1, 2, 3, 4, 5, 6].map((d) => mealAt(W1, d, 'breakfast')!);
      const keys = meals.map(mealKey);
      expect(new Set(keys).size).toBe(5);
      keys.forEach((key, i) => {
        const j = keys.indexOf(key);
        if (j === i) return;
        expect(Math.min(i - j, 7 - (i - j))).toBeGreaterThanOrEqual(3);
        expect(meals[i].extraIds).not.toEqual(meals[j].extraIds);
      });
    }
  });

  it('avoids the same dish twice in a day, apart from lunch again', () => {
    likeCurries('lunch', ['rajma', 'dal-tadka', 'palak-paneer']);
    likeCurries('dinner', ['rajma', 'dal-tadka', 'palak-paneer']);
    setTiffinAtNight(db, true);
    like('breakfast', ['idli', 'upma', 'plain-dosa']);
    for (let run = 0; run < 20; run++) {
      planWeek(db, W1, 'nonveg');
      const { places } = getWeek(db, W1, 'nonveg');
      const keyAt = (weekday: number, slotId: string) =>
        mealKey(places.find((p) => p.weekday === weekday && p.slotId === slotId)!.meal!);
      for (let d = 0; d < 7; d++) {
        expect(keyAt(d, 'breakfast')).not.toBe(keyAt(d, 'dinner'));
        expect(keyAt(d, 'lunch')).not.toBe(keyAt(d, 'dinner'));
      }
    }
  });

  it('uses the only pick every day and leaves meals without picks empty', () => {
    likeCurries('lunch', ['rajma']);
    planWeek(db, W1, 'nonveg', steady);
    expect(new Set(lunches(W1))).toEqual(new Set(['curry:rajma']));
    expect(mealAt(W1, 0, 'breakfast')).toBeNull();
    expect(fillPlaces([], getPicks(db, 'nonveg'))).toEqual([]);
  });

  it('follows the days and times of each slot', () => {
    like('snack', ['samosa']);
    updateSlot(db, 'evening', { daysMask: 31 });
    planWeek(db, W1, 'nonveg');
    expect(getWeek(db, W1, 'nonveg').places.filter((p) => p.slotId === 'evening')).toHaveLength(5);
    updateSlot(db, 'evening', { enabled: false });
    expect(getWeek(db, W1, 'nonveg').places.some((p) => p.slotId === 'evening')).toBe(false);
  });
});

describe('a repeating plan', () => {
  beforeEach(() => {
    likeCurries('lunch', ['rajma', 'dal-tadka', 'palak-paneer']);
    planWeek(db, W1, 'nonveg');
  });

  it('carries on until it is turned off, and can be turned on again', () => {
    expect(lunches(W3)).toEqual(lunches(W1));
    const before = lunches(W1);
    setRepeating(db, W1, false);
    expect(isRepeating(db, W1)).toBe(false);
    expect(lunches(W1)).toEqual(before);
    expect(getWeek(db, W2, 'nonveg').plan).toBeNull();
    setRepeating(db, W1, true);
    expect(lunches(W3)).toEqual(before);
  });

  it('changes one meal for this week only', () => {
    const usual = mealAt(W1, WED, 'lunch');
    saveChoice(db, { week: W1, weekday: WED, slotId: 'lunch', scope: 'week' }, { meal: curdRice });
    expect(mealAt(W1, WED, 'lunch')).toEqual(curdRice);
    expect(mealAt(W2, WED, 'lunch')).toEqual(usual);
    expect(getChanges(db, W2, 'nonveg').size).toBe(0);
  });

  it('changes a day for every week, leaving past weeks alone', () => {
    const usual = mealAt(W1, WED, 'lunch');
    saveChoice(db, { week: W2, weekday: WED, slotId: 'lunch', scope: 'every' }, { meal: curdRice });
    expect(mealAt(W1, WED, 'lunch')).toEqual(usual);
    expect(mealAt(W2, WED, 'lunch')).toEqual(curdRice);
    expect(mealAt(W3, WED, 'lunch')).toEqual(curdRice);
  });

  it('passes an every-week change on to a week already changed, but not over its own change', () => {
    const at = { weekday: WED, slotId: 'lunch' };
    saveChoice(db, { week: W2, weekday: 0, slotId: 'lunch', scope: 'week' }, { meal: curdRice });
    saveChoice(db, { week: W1, ...at, scope: 'every' }, { meal: curdRice });
    expect(mealAt(W2, WED, 'lunch')).toEqual(curdRice);

    const other: Meal = { dishIds: ['roti'], mainId: 'rajma', extraIds: ['curd'] };
    saveChoice(db, { week: W1, weekday: 0, slotId: 'lunch', scope: 'every' }, { meal: other });
    expect(mealAt(W2, 0, 'lunch')).toEqual(curdRice);
    expect(mealAt(W3, 0, 'lunch')).toEqual(other);
  });

  it('keeps an every-week change in a week that also has its own changes', () => {
    saveChoice(db, { week: W1, weekday: 0, slotId: 'lunch', scope: 'week' }, { meal: curdRice });
    saveChoice(db, { week: W1, weekday: WED, slotId: 'lunch', scope: 'every' }, { meal: curdRice });
    expect(mealAt(W1, WED, 'lunch')).toEqual(curdRice);
    expect(mealAt(W3, WED, 'lunch')).toEqual(curdRice);
    expect(mealAt(W3, 0, 'lunch')).not.toEqual(curdRice);
  });

  it('edits this week in place once nothing repeats', () => {
    setRepeating(db, W1, false);
    saveChoice(db, { week: W1, weekday: WED, slotId: 'lunch', scope: 'week' }, { meal: curdRice });
    expect(mealAt(W1, WED, 'lunch')).toEqual(curdRice);
    setRepeating(db, W1, true);
    expect(mealAt(W2, WED, 'lunch')).toEqual(curdRice);
  });
});

describe('next week', () => {
  beforeEach(() => {
    likeCurries('lunch', ['rajma', 'dal-tadka', 'palak-paneer']);
    planWeek(db, W1, 'nonveg');
    saveChoice(db, { week: W2, weekday: WED, slotId: 'lunch', scope: 'week' }, { meal: curdRice });
  });

  it('goes back to usual, unless it is made the weekly plan', () => {
    const usual = mealAt(W1, WED, 'lunch');
    expect(getChanges(db, W2, 'nonveg')).toEqual(new Set(['2:lunch']));
    expect(mealAt(W3, WED, 'lunch')).toEqual(usual);
    setKept(db, W2, true);
    expect(mealAt(W3, WED, 'lunch')).toEqual(curdRice);
    setKept(db, W2, false);
    expect(mealAt(W2, WED, 'lunch')).toEqual(curdRice);
    expect(mealAt(W3, WED, 'lunch')).toEqual(usual);
    resetWeek(db, W2);
    expect(mealAt(W2, WED, 'lunch')).toEqual(usual);
  });

  it('can be mixed up without changing the usual week', () => {
    const usual = lunches(W1);
    planWeek(db, W2, 'nonveg');
    expect(lunches(W1)).toEqual(usual);
    expect(lunches(W3)).toEqual(usual);
    expect(lunches(W2)).not.toContain('dish:curd-rice');
  });

  it('can copy the week before when nothing repeats', () => {
    resetWeek(db, W2);
    setRepeating(db, W1, false);
    copyLastWeek(db, W2);
    expect(lunches(W2)).toEqual(lunches(W1));
    expect(getWeek(db, W3, 'nonveg').plan).toBeNull();
  });
});

describe('a week chosen by hand', () => {
  const at = (weekday: number, slotId: string) => {
    const { places } = getWeek(db, W1, 'nonveg');
    return { places, place: places.find((p) => p.weekday === weekday && p.slotId === slotId)! };
  };

  it('starts empty, and is only for that week until it is repeated', () => {
    startEmpty(db, W1);
    const { plan, places } = getWeek(db, W1, 'nonveg');
    expect(plan).not.toBeNull();
    expect(places.every((p) => !p.meal && !p.off)).toBe(true);
    saveChoice(db, { week: W1, weekday: WED, slotId: 'lunch', scope: 'week' }, { meal: curdRice });
    expect(mealAt(W1, WED, 'lunch')).toEqual(curdRice);
    expect(getWeek(db, W2, 'nonveg').plan).toBeNull();
    setRepeating(db, W1, true);
    expect(mealAt(W2, WED, 'lunch')).toEqual(curdRice);
  });

  it('can have the rest filled', () => {
    likeCurries('lunch', ['rajma']);
    startEmpty(db, W1);
    saveChoice(db, { week: W1, weekday: WED, slotId: 'lunch', scope: 'week' }, { meal: curdRice });
    fillGaps(db, W1, 'nonveg', 0, steady);
    expect(mealAt(W1, WED, 'lunch')).toEqual(curdRice);
    expect(lunches(W1).filter((m) => m === 'curry:rajma')).toHaveLength(6);
    expect(getWeek(db, W2, 'nonveg').plan).toBeNull();
  });

  it('goes to the next open meal, past a dinner that follows lunch', () => {
    startEmpty(db, W1);
    const { places, place } = at(WED, 'lunch');
    const after = (meal: Meal | null, allTiffin = false) => {
      const next = nextOpen(
        places.filter((p) => p.mealType !== 'snack'),
        place,
        meal,
        allTiffin,
      );
      return next && `${next.weekday}:${next.slotId}`;
    };
    expect(after(curdRice)).toBe('3:breakfast');
    expect(after(null)).toBe('2:dinner');
    expect(after(curdRice, true)).toBe('2:dinner');
    const last = at(6, 'dinner');
    expect(nextOpen(last.places, last.place, curdRice, false)?.weekday).toBeUndefined();
  });
});

describe('changes elsewhere', () => {
  beforeEach(() => {
    likeCurries('lunch', ['rajma', 'kodi-kura']);
    planWeek(db, W1, 'nonveg');
  });

  it('empty a meal that becomes a never, and undo brings it back', () => {
    const before = lunches(W1);
    saveNever(db, 'dinner', { kind: 'curry', id: 'rajma' });
    expect(lunches(W1)).toContain(null);
    expect(lunches(W1)).not.toContain('curry:rajma');
    restoreNever(db, { kind: 'curry', id: 'rajma' });
    expect(lunches(W1)).toEqual(before);
  });

  it('hide meat from a vegetarian week and refill it', () => {
    const veg = () => getWeek(db, W1, 'veg').places.filter((p) => p.slotId === 'lunch');
    expect(veg().some((p) => p.meal === null)).toBe(true);
    fillGaps(db, W1, 'veg');
    expect(veg().every((p) => p.meal?.mainId === 'rajma')).toBe(true);
  });

  it('fill a new snack time without touching other meals', () => {
    const before = lunches(W1);
    like('snack', ['samosa']);
    addSnackSlot(db);
    const added = getSlots(db).find((s) => s.id === 'snack-1')!;
    expect(mealAt(W1, 0, added.id)).toBeNull();
    fillGaps(db, W1, 'nonveg');
    expect(mealAt(W1, 0, added.id)?.dishIds).toEqual(['samosa']);
    expect(lunches(W1)).toEqual(before);
    removeSlot(db, added.id);
    expect(getSlots(db)).toHaveLength(4);
  });

  it('never leave two plans of one kind on the same week', () => {
    for (let i = 0; i < 3; i++) {
      planWeek(db, W2, 'nonveg');
      setKept(db, W2, true);
      setKept(db, W2, false);
    }
    expect(db.select().from(weekPlans).all()).toHaveLength(2);
  });
});

describe('dinner', () => {
  const at = { weekday: WED, slotId: 'dinner' };
  const dinner = (week: string) =>
    getWeek(db, week, 'nonveg').places.find((p) => p.weekday === WED && p.slotId === 'dinner')!;
  const roti: Meal = { dishIds: ['roti'], mainId: 'chole', extraIds: [] };

  beforeEach(() => {
    likeCurries('lunch', ['rajma', 'dal-tadka', 'palak-paneer']);
    likeCurries('dinner', ['chole']);
    planWeek(db, W1, 'nonveg', steady);
  });

  it('is the same as lunch, and follows when lunch changes', () => {
    expect(dinner(W1)).toMatchObject({ meal: mealAt(W1, WED, 'lunch'), sameAsLunch: true });
    saveChoice(db, { week: W1, weekday: WED, slotId: 'lunch', scope: 'week' }, { meal: curdRice });
    expect(dinner(W1)).toMatchObject({ meal: curdRice, sameAsLunch: true });
    expect(dinner(W2).meal).toEqual(mealAt(W2, WED, 'lunch'));
  });

  it('can be something else for a day, and go back', () => {
    saveChoice(db, { week: W1, ...at, scope: 'week' }, { meal: roti });
    saveChoice(db, { week: W1, weekday: WED, slotId: 'lunch', scope: 'week' }, { meal: curdRice });
    expect(dinner(W1).meal).toEqual(roti);
    expect(dinner(W1).sameAsLunch).toBeUndefined();
    expect(dinner(W2).sameAsLunch).toBe(true);
    saveChoice(db, { week: W1, ...at, scope: 'week' }, null);
    expect(dinner(W1).meal).toEqual(curdRice);
  });

  it('is left alone by filling, and when nobody is cooking', () => {
    fillGaps(db, W1, 'nonveg', 0, steady);
    expect(dinner(W1).sameAsLunch).toBe(true);
    saveChoice(db, { week: W1, ...at, scope: 'week' }, { off: 'out' });
    expect(dinner(W1)).toMatchObject({ meal: null, off: 'out' });
  });

  it('gets a dish of its own on a day without lunch', () => {
    saveChoice(
      db,
      { week: W1, weekday: WED, slotId: 'lunch', scope: 'week' },
      { off: 'out' },
    );
    expect(dinner(W1).meal).toBeNull();
    fillGaps(db, W1, 'nonveg', 0, steady);
    expect(dinner(W1).meal?.mainId).toBe('chole');
    expect(choicesAt(getTable(db, 'nonveg')).dinner.map((c) => c.id)).toEqual(
      expect.arrayContaining(['chole', 'rajma', 'dal-tadka', 'palak-paneer']),
    );
  });

  it('comes from the lunches when no dinners were picked', () => {
    saveNever(db, 'dinner', { kind: 'curry', id: 'chole' });
    saveChoice(db, { week: W1, weekday: WED, slotId: 'lunch', scope: 'week' }, { off: 'out' });
    fillGaps(db, W1, 'nonveg', 0, steady);
    expect(['rajma', 'dal-tadka', 'palak-paneer']).toContain(dinner(W1).meal?.mainId);
  });

  it('is never lunch when everyone has tiffin at night', () => {
    setTiffinAtNight(db, true);
    expect(dinner(W1).meal).toBeNull();
  });
});

describe('several dishes in a meal', () => {
  const at = { week: W1, weekday: WED, slotId: 'lunch', scope: 'week' as const };
  const both: Meal = {
    dishIds: ['rice'],
    mainId: 'tomato-pappu',
    extraIds: ['curd'],
    more: [
      { kind: 'curry', id: 'bendakaya-fry' },
      { kind: 'curry', id: 'kodi-kura' },
    ],
  };

  beforeEach(() => {
    likeCurries('lunch', ['rajma', 'dal-tadka']);
    planWeek(db, W1, 'nonveg', steady);
    saveChoice(db, at, { meal: both });
  });

  it('are kept in order, had again at dinner, and copied with the week', () => {
    expect(mealAt(W1, WED, 'lunch')).toEqual(both);
    expect(mealAt(W1, WED, 'dinner')).toEqual(both);
    copyLastWeek(db, W2);
    expect(mealAt(W2, WED, 'lunch')).toEqual(both);
    expect(describeMeal(both, getNames(db)).title.split(' + ')).toHaveLength(3);
    saveChoice(db, at, { meal: { ...both, more: undefined } });
    expect(mealAt(W1, WED, 'lunch')?.more).toBeUndefined();
  });

  it('leave out only the one that nobody has', () => {
    const veg = getWeek(db, W1, 'veg').places.find((p) => p.weekday === WED && p.slotId === 'lunch');
    expect(veg?.meal?.more).toEqual([{ kind: 'curry', id: 'bendakaya-fry' }]);
    saveNever(db, 'lunch', { kind: 'curry', id: 'tomato-pappu' });
    // The next one leads, still on rice.
    expect(mealAt(W1, WED, 'lunch')).toEqual({
      dishIds: ['rice'],
      mainId: 'bendakaya-fry',
      extraIds: ['curd'],
      more: [{ kind: 'curry', id: 'kodi-kura' }],
    });
    restoreNever(db, { kind: 'curry', id: 'tomato-pappu' });
    expect(mealAt(W1, WED, 'lunch')).toEqual(both);
  });

  it('keep rice for a curry only', () => {
    const idli = { kind: 'dish', id: 'idli' } as const;
    const curry = { kind: 'curry', id: 'rajma' } as const;
    expect(mealOfDishes([idli, curry], ['rice'], [])).toEqual({
      dishIds: ['idli'],
      mainId: null,
      extraIds: [],
      more: [curry, { kind: 'dish', id: 'rice' }],
    });
    expect(mealOfDishes([idli], ['rice'], ['sambar'])).toEqual({
      dishIds: ['idli'],
      mainId: null,
      extraIds: ['sambar'],
    });
    expect(mealOfDishes([], ['rice'], [])).toBeNull();
  });
});

describe('a meal without a dish', () => {
  const FRI = 4;
  const friday = { weekday: FRI, slotId: 'lunch' };
  const at = (week: string) =>
    getWeek(db, week, 'nonveg').places.find((p) => p.weekday === FRI && p.slotId === 'lunch')!;

  beforeEach(() => {
    likeCurries('lunch', ['rajma', 'dal-tadka', 'palak-paneer', 'chole']);
    planWeek(db, W1, 'nonveg', steady);
  });

  it('is left alone by filling when nobody is cooking', () => {
    saveChoice(db, { week: W1, ...friday, scope: 'week' }, { off: 'out' });
    expect(at(W1)).toMatchObject({ meal: null, off: 'out' });
    fillGaps(db, W1, 'nonveg', 0, steady);
    expect(at(W1).off).toBe('out');
    // Only that week, so the next one is as usual.
    expect(at(W2)).toMatchObject({ off: null });
    expect(at(W2).meal).not.toBeNull();
  });

  it('is filled when it was left for later, only for that week', () => {
    const usual = at(W2).meal;
    saveChoice(db, { week: W1, ...friday, scope: 'week' }, null);
    expect(at(W1)).toMatchObject({ meal: null, off: null });
    fillGaps(db, W1, 'nonveg', 0, () => 0.1);
    expect(at(W1).meal).not.toBeNull();
    expect(at(W2).meal).toEqual(usual);
  });

  it('repeats, shows as a change, and survives a new mix', () => {
    saveChoice(db, { week: W2, ...friday, scope: 'every' }, { off: 'fasting' });
    expect(at(W1).meal).not.toBeNull();
    expect(at(W3).off).toBe('fasting');
    expect(getChanges(db, W2, 'nonveg')).toEqual(new Set([`${FRI}:lunch`]));
    planWeek(db, W3, 'nonveg', steady);
    expect(at(W3).off).toBe('fasting');
    expect(lunches(W3).filter((k) => k === null)).toHaveLength(1);
  });

  it('comes back with a dish, and copies with the week', () => {
    saveChoice(db, { week: W1, ...friday, scope: 'week' }, { off: 'off' });
    copyLastWeek(db, W2);
    expect(at(W2).off).toBe('off');
    saveChoice(db, { week: W1, ...friday, scope: 'week' }, { meal: curdRice });
    expect(at(W1)).toMatchObject({ meal: curdRice, off: null });
  });

  it('can be taken off every week', () => {
    saveChoice(db, { week: W1, ...friday, scope: 'every' }, null);
    expect([at(W1).meal, at(W3).meal]).toEqual([null, null]);
    fillGaps(db, W1, 'nonveg', 0, steady);
    expect(at(W3).meal).not.toBeNull();
  });
});
