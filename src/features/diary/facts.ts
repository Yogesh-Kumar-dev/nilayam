import { and, eq, gte, inArray, isNotNull, isNull, lte } from 'drizzle-orm';

import { getOccasionsOn } from '@/features/devotion/occasions';
import { choreLogs, chores, thingHistory, things } from '@/features/household/schema';
import { describeMeal, getNames, type Names } from '@/features/meals/plan/describe';
import { basesOf, type Meal } from '@/features/meals/plan/fill';
import { getMenu } from '@/features/meals/plan/menu';
import { readPast } from '@/features/meals/plan/past';
import { nameBill } from '@/features/shopping/notes';
import { shoppingItems, shoppingNotes } from '@/features/shopping/schema';
import type { SyncDb } from '@/shared/db/types';
import { addDays, dayKey, timeOn } from '@/shared/lib/dates';
import { uniqueWords } from '@/shared/lib/words';
import { getCooks } from '@/shared/profile/cook';
import type { RoomName } from '@/shared/theme/colors';
import type { IconName } from '@/shared/ui/icon';

/** Something Nilayam already knows about a day. Never health, and never an amount. */
export type Fact = {
  key: string;
  day: string;
  kind: 'festival' | 'meal' | 'bought' | 'chore' | 'thing';
  what: string;
  line: string;
  /** More words to find it by, such as a dish's name in the other language. */
  also: string;
  /** Each thing in it, when `what` can't name them all. */
  each?: string[];
};

export const LOOKS: Record<Fact['kind'], { room: RoomName; icon: IconName }> = {
  festival: { room: 'devotion', icon: 'star' },
  meal: { room: 'meals', icon: 'meals' },
  bought: { room: 'household', icon: 'basket' },
  chore: { room: 'household', icon: 'check' },
  thing: { room: 'household', icon: 'work' },
};
const ORDER = Object.keys(LOOKS) as Fact['kind'][];

/** "Idli, gongura pappu and rice". Names in Telugu have no "and" between them. */
function listOf(words: readonly string[]): string {
  const [first = '', ...rest] = uniqueWords(words);
  const all = [first, ...rest.map((w) => w.toLowerCase())];
  if (all.length === 1 || all.some((w) => /[\u0C00-\u0C7F]/.test(w))) return all.join(', ');
  return `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`;
}

function mealFact(
  day: string,
  places: readonly { meal: Meal | null; sameAsLunch?: boolean }[],
  names: Names,
  today: string,
): Fact[] {
  const meals = places.flatMap((p) => (p.meal && !p.sameAsLunch ? [p.meal] : []));
  if (meals.length === 0) return [];
  const described = meals.map((m) => describeMeal(m, names));
  const bases = meals.flatMap(basesOf).map((id) => names.dishes.get(id)?.name ?? '');
  return [
    {
      key: `meal:${day}`,
      day,
      kind: 'meal',
      what: listOf([...described.flatMap((d) => d.title.split(' + ')), ...bases]),
      // Today's may still change, or not be cooked yet.
      line: day === today ? 'On the menu' : 'Cooked',
      also: described.map((d) => `${d.other} ${d.detail}`).join(' '),
    },
  ];
}

/** From one day to another, both included and never after today. Latest day first. */
export function getFacts(db: SyncDb, from: string, until: string, today: string): Fact[] {
  const to = until < today ? until : today;
  const facts: Fact[] = getOccasionsOn(db, from, to).map(({ name, day }, i) => ({
    key: `festival:${day}:${i}`,
    day,
    kind: 'festival',
    what: name,
    line: 'In Devotion',
    also: '',
  }));

  if (getCooks(db)) {
    const names = getNames(db);
    const byDay = new Map<string, ReturnType<typeof readPast>>();
    for (const place of readPast(db, from, to)) {
      const places = byDay.get(place.day);
      if (places) places.push(place);
      else byDay.set(place.day, [place]);
    }
    if (from <= today && today <= to && !byDay.has(today)) {
      facts.push(...mealFact(today, getMenu(db, today).meals, names, today));
    }
    byDay.forEach((places, day) => facts.push(...mealFact(day, places, names, today)));
  }

  const notes = db
    .select({ id: shoppingNotes.id, day: shoppingNotes.doneOn })
    .from(shoppingNotes)
    .where(
      and(
        isNotNull(shoppingNotes.doneOn),
        gte(shoppingNotes.doneOn, from),
        lte(shoppingNotes.doneOn, to),
      ),
    )
    .all();
  const items =
    notes.length === 0
      ? []
      : db
          .select({ noteId: shoppingItems.noteId, name: shoppingItems.name })
          .from(shoppingItems)
          .where(
            and(
              inArray(
                shoppingItems.noteId,
                notes.map((n) => n.id),
              ),
              eq(shoppingItems.got, true),
              isNull(shoppingItems.medicineId),
            ),
          )
          .all();
  for (const { id, day } of notes) {
    const bought = items.filter((i) => i.noteId === id);
    if (!day || bought.length === 0) continue;
    facts.push({
      key: `bought:${id}`,
      day,
      kind: 'bought',
      what: nameBill(bought),
      line: 'Bought',
      also: '',
      each: bought.map((b) => b.name),
    });
  }

  // By when it was done, which can be later than the day it was for.
  const done = db
    .select({ id: chores.id, name: chores.name, day: choreLogs.day, at: choreLogs.finishedAt })
    .from(choreLogs)
    .innerJoin(chores, eq(chores.id, choreLogs.choreId))
    .where(
      and(
        eq(choreLogs.outcome, 'done'),
        gte(choreLogs.finishedAt, timeOn(from, 0)),
        lte(choreLogs.finishedAt, timeOn(addDays(to, 1), 0) - 1),
      ),
    )
    .all();
  for (const { id, name, day, at } of done) {
    facts.push({
      key: `chore:${id}:${day}`,
      day: at === null ? day : dayKey(new Date(at)),
      kind: 'chore',
      what: name,
      line: 'Chore done',
      also: '',
    });
  }

  const work = db
    .select({
      id: thingHistory.id,
      name: thingHistory.name,
      day: thingHistory.day,
      thing: things.name,
    })
    .from(thingHistory)
    .innerJoin(things, eq(things.id, thingHistory.thingId))
    .where(and(gte(thingHistory.day, from), lte(thingHistory.day, to)))
    .all();
  for (const { id, name, day, thing } of work) {
    facts.push({
      key: `thing:${id}`,
      day,
      kind: 'thing',
      what: name,
      line: `For ${thing}`,
      also: thing,
    });
  }

  return facts.sort(
    (a, b) => b.day.localeCompare(a.day) || ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind),
  );
}
