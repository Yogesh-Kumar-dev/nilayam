import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

import { contacts } from '@/features/household/schema';

import {
  ALLERGENS,
  CARD_KINDS,
  DIETS,
  MEAL_TYPES,
  NEVER_REASONS,
  PAIRING_ROLES,
  PREFERENCE_STATUSES,
} from './constants';

const now = sql`(unixepoch())`;

// ---------------------------------------------------------------- Catalogue
// Loaded by the seed. Ids are readable slugs so that updates can match rows.

export const dishes = sqliteTable('dishes', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  nameTe: text('name_te').notNull().default(''),
  about: text('about').notNull(),
  diet: text('diet', { enum: DIETS }).notNull(),
  /** Rice and roti. Never swiped on: at lunch and dinner you swipe on curries. */
  isBase: integer('is_base', { mode: 'boolean' }).notNull().default(false),
  isDeepFried: integer('is_deep_fried', { mode: 'boolean' }).notNull().default(false),
});

export const dishMealTypes = sqliteTable(
  'dish_meal_types',
  {
    dishId: text('dish_id')
      .notNull()
      .references(() => dishes.id, { onDelete: 'cascade' }),
    mealType: text('meal_type', { enum: MEAL_TYPES }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.dishId, t.mealType] }),
    index('dish_meal_types_meal_idx').on(t.mealType),
  ],
);

export const dishAllergens = sqliteTable(
  'dish_allergens',
  {
    dishId: text('dish_id')
      .notNull()
      .references(() => dishes.id, { onDelete: 'cascade' }),
    allergen: text('allergen', { enum: ALLERGENS }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.dishId, t.allergen] })],
);

export const pairings = sqliteTable('pairings', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  nameTe: text('name_te').notNull().default(''),
  about: text('about').notNull(),
  diet: text('diet', { enum: DIETS }).notNull(),
  isDeepFried: integer('is_deep_fried', { mode: 'boolean' }).notNull().default(false),
});

export const pairingAllergens = sqliteTable(
  'pairing_allergens',
  {
    pairingId: text('pairing_id')
      .notNull()
      .references(() => pairings.id, { onDelete: 'cascade' }),
    allergen: text('allergen', { enum: ALLERGENS }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.pairingId, t.allergen] })],
);

/** What goes with what. Stops the app suggesting samosa with rasam. */
export const dishPairings = sqliteTable(
  'dish_pairings',
  {
    dishId: text('dish_id')
      .notNull()
      .references(() => dishes.id, { onDelete: 'cascade' }),
    pairingId: text('pairing_id')
      .notNull()
      .references(() => pairings.id, { onDelete: 'cascade' }),
    role: text('role', { enum: PAIRING_ROLES }).notNull(),
    /**
     * Already selected when the card appears. For an `extra`, the side shown
     * with the dish. For a `main`, the base shown with the curry; a curry with
     * both rice and roti as defaults starts with both chosen.
     */
    isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.dishId, t.pairingId] }),
    index('dish_pairings_pairing_idx').on(t.pairingId),
  ],
);

// -------------------------------------------------------------- Preferences
// "Not now" is not stored: it only skips the card for this session.

export const dishPreferences = sqliteTable(
  'dish_preferences',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    dishId: text('dish_id')
      .notNull()
      .references(() => dishes.id, { onDelete: 'cascade' }),
    mealType: text('meal_type', { enum: MEAL_TYPES }).notNull(),
    status: text('status', { enum: PREFERENCE_STATUSES }).notNull(),
    reason: text('reason', { enum: NEVER_REASONS }),
    updatedAt: integer('updated_at').notNull().default(now),
  },
  (t) => [
    uniqueIndex('dish_preferences_dish_meal_uq').on(t.dishId, t.mealType),
    check('dish_preferences_reason_ck', sql`${t.reason} is null or ${t.status} = 'never'`),
  ],
);

/** The sides chosen for a liked dish. */
export const dishPreferencePairings = sqliteTable(
  'dish_preference_pairings',
  {
    preferenceId: integer('preference_id')
      .notNull()
      .references(() => dishPreferences.id, { onDelete: 'cascade' }),
    pairingId: text('pairing_id')
      .notNull()
      .references(() => pairings.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.preferenceId, t.pairingId] })],
);

/** Likes and nevers for curries. "Never" hides the curry at every meal. */
export const pairingPreferences = sqliteTable(
  'pairing_preferences',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    pairingId: text('pairing_id')
      .notNull()
      .references(() => pairings.id, { onDelete: 'cascade' }),
    mealType: text('meal_type', { enum: MEAL_TYPES }).notNull(),
    status: text('status', { enum: PREFERENCE_STATUSES }).notNull(),
    reason: text('reason', { enum: NEVER_REASONS }),
    updatedAt: integer('updated_at').notNull().default(now),
  },
  (t) => [
    uniqueIndex('pairing_preferences_pairing_meal_uq').on(t.pairingId, t.mealType),
    check('pairing_preferences_reason_ck', sql`${t.reason} is null or ${t.status} = 'never'`),
  ],
);

/** The bases chosen for a liked curry. Rice and roti together are two rows. */
export const pairingPreferenceBases = sqliteTable(
  'pairing_preference_bases',
  {
    preferenceId: integer('preference_id')
      .notNull()
      .references(() => pairingPreferences.id, { onDelete: 'cascade' }),
    dishId: text('dish_id')
      .notNull()
      .references(() => dishes.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.preferenceId, t.dishId] })],
);

/** What goes along with a liked curry, such as chaaru or curd. */
export const pairingPreferenceExtras = sqliteTable(
  'pairing_preference_extras',
  {
    preferenceId: integer('preference_id')
      .notNull()
      .references(() => pairingPreferences.id, { onDelete: 'cascade' }),
    pairingId: text('pairing_id')
      .notNull()
      .references(() => pairings.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.preferenceId, t.pairingId] })],
);

// ----------------------------------------------------------- The family table
// Everyone who eats here apart from you. Your own likes are above, your diet is in
// `app_meta`, and what you avoid comes from your health issues.

export const eaters = sqliteTable('eaters', {
  contactId: integer('contact_id')
    .primaryKey()
    .references(() => contacts.id, { onDelete: 'cascade' }),
  /** Off keeps what is known about them, for when they live here again. */
  atHome: integer('at_home', { mode: 'boolean' }).notNull().default(true),
  /** Not eating here for now, such as on a trip. */
  away: integer('away', { mode: 'boolean' }).notNull().default(false),
  diet: text('diet', { enum: DIETS }).notNull(),
});

/** Open to the family, unlike what is behind the lock on their page. */
export const eaterAllergens = sqliteTable(
  'eater_allergens',
  {
    contactId: integer('contact_id')
      .notNull()
      .references(() => contacts.id, { onDelete: 'cascade' }),
    allergen: text('allergen', { enum: ALLERGENS }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.contactId, t.allergen] })],
);

/** Whether they eat a dish, at any meal, so a curry is asked about only once. */
export const eaterAnswers = sqliteTable(
  'eater_answers',
  {
    contactId: integer('contact_id')
      .notNull()
      .references(() => contacts.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: CARD_KINDS }).notNull(),
    /** A dish, or a pairing for a curry. */
    itemId: text('item_id').notNull(),
    eats: integer('eats', { mode: 'boolean' }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.contactId, t.kind, t.itemId] })],
);

// ---------------------------------------------------------------- Week plan

/** When you eat. Snacks can have several slots; the rest have one each. */
export const mealSlots = sqliteTable(
  'meal_slots',
  {
    id: text('id').primaryKey(),
    mealType: text('meal_type', { enum: MEAL_TYPES }).notNull(),
    name: text('name').notNull(),
    /** Minutes after midnight, local time. */
    minuteOfDay: integer('minute_of_day').notNull(),
    /** One bit per day, Monday = 1 up to Sunday = 64. 127 is every day. */
    daysMask: integer('days_mask').notNull().default(127),
    enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
  },
  (t) => [
    check('meal_slots_minute_ck', sql`${t.minuteOfDay} between 0 and 1439`),
    check('meal_slots_days_ck', sql`${t.daysMask} between 0 and 127`),
  ],
);

/**
 * A week of meals. To find the plan for a week, use the one-off plan starting
 * that Monday if there is one, otherwise the latest repeating plan that starts
 * on or before it. "Just this week" writes a one-off; "every Wednesday" writes
 * a new repeating plan, so past weeks keep showing what was planned then. Once
 * the latest repeating plan has ended, nothing repeats: an earlier one doesn't
 * come back.
 */
export const weekPlans = sqliteTable(
  'week_plans',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The Monday it starts on, as YYYY-MM-DD in local time. */
    startsOn: text('starts_on').notNull(),
    repeats: integer('repeats', { mode: 'boolean' }).notNull(),
    /** For a repeating plan that was stopped: the first Monday without it. */
    endsBefore: text('ends_before'),
    createdAt: integer('created_at').notNull().default(now),
  },
  (t) => [uniqueIndex('week_plans_start_repeats_uq').on(t.startsOn, t.repeats)],
);

export const planEntries = sqliteTable(
  'plan_entries',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    planId: integer('plan_id')
      .notNull()
      .references(() => weekPlans.id, { onDelete: 'cascade' }),
    /** Monday = 0 up to Sunday = 6. */
    weekday: integer('weekday').notNull(),
    slotId: text('slot_id')
      .notNull()
      .references(() => mealSlots.id, { onDelete: 'cascade' }),
  },
  (t) => [
    uniqueIndex('plan_entries_plan_day_slot_uq').on(t.planId, t.weekday, t.slotId),
    index('plan_entries_slot_idx').on(t.slotId),
    check('plan_entries_weekday_ck', sql`${t.weekday} between 0 and 6`),
  ],
);

export const planEntryDishes = sqliteTable(
  'plan_entry_dishes',
  {
    entryId: integer('entry_id')
      .notNull()
      .references(() => planEntries.id, { onDelete: 'cascade' }),
    dishId: text('dish_id')
      .notNull()
      .references(() => dishes.id, { onDelete: 'restrict' }),
  },
  (t) => [primaryKey({ columns: [t.entryId, t.dishId] })],
);

export const planEntryPairings = sqliteTable(
  'plan_entry_pairings',
  {
    entryId: integer('entry_id')
      .notNull()
      .references(() => planEntries.id, { onDelete: 'cascade' }),
    pairingId: text('pairing_id')
      .notNull()
      .references(() => pairings.id, { onDelete: 'restrict' }),
    role: text('role', { enum: PAIRING_ROLES }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.entryId, t.pairingId] })],
);
