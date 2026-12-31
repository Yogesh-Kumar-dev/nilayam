/// <reference types="vite/client" />
import { eq, sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { setNamesFirst } from '@/features/meals/names';
import { describeMeal, getNames } from '@/features/meals/plan/describe';
import { getMealCards } from '@/features/meals/queries';
import { dishes, dishPreferences, mealSlots, pairings, planEntries, weekPlans } from '@/features/meals/schema';
import { seedMeals } from '@/features/meals/seed';
import { dishes as dishData } from '@/features/meals/seed/dishes';
import { curries, sides } from '@/features/meals/seed/pairings';
import { appMeta } from '@/shared/db/schema';

import oneSnackTime from '../drizzle/0014_one_snack_time.sql?raw';

import { createTestDb } from './db';

describe('seedMeals', () => {
  it('loads everything once', () => {
    const db = createTestDb();
    expect(seedMeals(db)).toBe(true);
    expect(seedMeals(db)).toBe(false);
    expect(db.select().from(dishes).all()).toHaveLength(dishData.length);
    expect(db.select().from(pairings).all()).toHaveLength(sides.length + curries.length);
  });

  it('updates the catalogue without touching what the user chose', () => {
    const db = createTestDb();
    seedMeals(db);
    db.insert(dishPreferences).values({ dishId: 'idli', mealType: 'breakfast', status: 'liked' }).run();
    db.update(mealSlots).set({ minuteOfDay: 450 }).where(eq(mealSlots.id, 'breakfast')).run();
    db.delete(mealSlots).where(eq(mealSlots.id, 'evening')).run();
    db.update(dishes).set({ name: 'Old name' }).where(eq(dishes.id, 'idli')).run();
    db.update(appMeta).set({ value: '0' }).run();

    expect(seedMeals(db)).toBe(true);

    expect(db.select().from(dishes).where(eq(dishes.id, 'idli')).get()?.name).toBe('Idly');
    expect(db.select().from(dishPreferences).all()).toHaveLength(1);
    expect(db.select().from(mealSlots).where(eq(mealSlots.id, 'breakfast')).get()?.minuteOfDay).toBe(450);
    expect(db.select().from(mealSlots).where(eq(mealSlots.id, 'evening')).get()).toBeUndefined();
  });
});

describe('one snack time', () => {
  const old = { id: 'mid-morning', mealType: 'snack', name: 'Mid-morning', minuteOfDay: 660, daysMask: 31 } as const;
  const carryOver = (db: ReturnType<typeof createTestDb>) => {
    for (const part of oneSnackTime.split('--> statement-breakpoint')) db.run(sql.raw(part));
    return db.select().from(mealSlots).where(eq(mealSlots.id, 'mid-morning')).get();
  };
  const start = (change = {}) => {
    const db = createTestDb();
    seedMeals(db);
    db.insert(mealSlots).values({ ...old, ...change }).run();
    return db;
  };

  it('takes the second one away if it was never used', () => {
    const db = start();
    expect(carryOver(db)).toBeUndefined();
    expect(db.select().from(mealSlots).where(eq(mealSlots.id, 'evening')).get()?.name).toBe('Snacks');
  });

  it('only turns it off if something was planned', () => {
    const db = start();
    const plan = db.insert(weekPlans).values({ startsOn: '2026-12-28', repeats: true }).returning().get();
    db.insert(planEntries).values({ planId: plan.id, weekday: 0, slotId: 'mid-morning' }).run();
    expect(carryOver(db)).toMatchObject({ enabled: false, name: 'Snacks' });
    expect(db.select().from(planEntries).all()).toHaveLength(1);
  });

  it('keeps one that was changed', () => {
    expect(carryOver(start({ minuteOfDay: 630 }))).toMatchObject({ enabled: true, minuteOfDay: 630 });
  });
});

describe('getMealCards', () => {
  const db = createTestDb();
  seedMeals(db);

  it('shows breakfast dishes with their sides', () => {
    const idli = getMealCards(db, 'breakfast').find((c) => c.id === 'idli');
    expect(idli?.kind).toBe('dish');
    expect(idli?.options.filter((o) => o.isDefault).map((o) => o.id)).toEqual(['sambar', 'coconut-chutney']);
  });

  it('shows curries and one-dish meals at lunch and dinner, never rice or roti', () => {
    for (const meal of ['lunch', 'dinner'] as const) {
      const cards = getMealCards(db, meal);
      expect(cards.some((c) => c.kind === 'dish' && c.id === 'pulihora')).toBe(true);
      expect(cards.filter((c) => c.kind === 'curry')).toHaveLength(curries.length);
      expect(cards.some((c) => c.id === 'rice' || c.id === 'roti')).toBe(false);
    }
  });

  it('offers every curry with rice and roti, starting on the usual one', () => {
    const cards = getMealCards(db, 'lunch');
    const bases = (id: string) => cards.find((c) => c.id === id)?.options;
    expect(bases('gutti-vankaya')?.map((o) => o.id)).toEqual(['rice', 'roti']);
    expect(bases('gutti-vankaya')?.filter((o) => o.isDefault).map((o) => o.id)).toEqual(['rice']);
    expect(bases('dal-tadka')?.filter((o) => o.isDefault)).toHaveLength(2);
  });
});

describe('dish names', () => {
  it('come in both languages, in the order chosen', () => {
    const db = createTestDb();
    seedMeals(db);
    const card = () => getMealCards(db, 'lunch').find((c) => c.id === 'gutti-vankaya');
    const planned = () =>
      describeMeal({ dishIds: ['rice'], mainId: 'gutti-vankaya', extraIds: ['rasam'] }, getNames(db));
    expect(card()).toMatchObject({ name: 'గుత్తి వంకాయ', other: 'Gutti vankaya' });
    expect(card()?.options[0].name).toBe('అన్నం');
    expect(planned()).toEqual({
      title: 'గుత్తి వంకాయ',
      other: 'Gutti vankaya',
      detail: 'అన్నం, చారు (rice, chaaru)',
    });
    setNamesFirst(db, 'en');
    expect(card()).toMatchObject({ name: 'Gutti vankaya', other: 'గుత్తి వంకాయ' });
    expect(planned()).toMatchObject({ title: 'Gutti vankaya', detail: 'Rice, chaaru (అన్నం, చారు)' });
  });
});

describe('database rules', () => {
  const db = createTestDb();
  seedMeals(db);

  it('rejects a reason on a liked dish', () => {
    expect(() =>
      db.insert(dishPreferences).values({ dishId: 'idli', mealType: 'breakfast', status: 'liked', reason: 'taste' }).run(),
    ).toThrow();
  });

  it('allows one plan entry per day and slot', () => {
    const plan = db.insert(weekPlans).values({ startsOn: '2026-12-28', repeats: true }).returning().get();
    const entry = { planId: plan.id, weekday: 2, slotId: 'lunch' };
    db.insert(planEntries).values(entry).run();
    expect(() => db.insert(planEntries).values(entry).run()).toThrow();
    expect(() => db.insert(planEntries).values({ ...entry, weekday: 7 }).run()).toThrow();
  });
});
