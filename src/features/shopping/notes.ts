import { and, eq, inArray, max } from 'drizzle-orm';

import { getStocks, runsOut, setCount } from '@/features/health/stock';
import { addExpense } from '@/features/money/money';
import { guessKind } from '@/features/money/kinds';
import type { MoneyKind } from '@/features/money/constants';
import { expenses } from '@/features/money/schema';
import type { SyncDb } from '@/shared/db/types';
import { getValue, setValue } from '@/shared/db/values';
import { addDays, dayKey, formatDay } from '@/shared/lib/dates';

import { shoppingItems, shoppingNotes } from './schema';

export type Item = typeof shoppingItems.$inferSelect & {
  /** What it cost, or the whole bill it was on. */
  paid: number | null;
};
export type Note = typeof shoppingNotes.$inferSelect & { items: Item[] };

const LONGEST = 80;
const tidy = (text: string) => text.trim().replace(/\s+/g, ' ').slice(0, LONGEST);
/** "Rice, 10 kg" and "rice" are the same thing to buy. */
const thing = (name: string) => tidy(name.split(',')[0]).toLowerCase();

function readAll(db: SyncDb): Note[] {
  const items = db
    .select({ item: shoppingItems, paid: expenses.amount })
    .from(shoppingItems)
    .leftJoin(expenses, eq(expenses.id, shoppingItems.expenseId))
    .orderBy(shoppingItems.id)
    .all()
    .map(({ item, paid }) => ({ ...item, paid }));
  return db
    .select()
    .from(shoppingNotes)
    .orderBy(shoppingNotes.id)
    .all()
    .map((note) => ({ ...note, items: items.filter((i) => i.noteId === note.id) }));
}
/** In the order they were begun. One with nothing on it is only a blank paper, so it is left out. */
export const getNotes = (db: SyncDb) =>
  readAll(db).filter((n) => n.items.length > 0 || n.name !== '');
export const getNote = (db: SyncDb, id: number) => readAll(db).find((n) => n.id === id);
/** The one that is out. There can only be one. */
export const getActive = (db: SyncDb) => getNotes(db).find((n) => n.state === 'out');
/** Finished ones, the latest first. */
export const getOldNotes = (db: SyncDb) =>
  getNotes(db)
    .filter((n) => n.state === 'done')
    .sort((a, b) => (b.doneOn ?? '').localeCompare(a.doneOn ?? '') || b.id - a.id);

export const inBag = (note: Note) => note.items.filter((i) => i.got && !i.unpacked);
export const stillToGet = (note: Note) => note.items.filter((i) => !i.got);
/** What was paid for it. Things on one bill count once. */
export const totalOf = (note: Note) =>
  [...new Map(note.items.flatMap((i) => (i.paid ? [[i.expenseId, i.paid]] : []))).values()].reduce(
    (sum, paid) => sum + paid,
    0,
  );

/** What it was for the last time, or what its name says. */
function kindOf(db: SyncDb, name: string, medicineId: number | null): MoneyKind {
  if (medicineId !== null) return 'health';
  const before = db
    .select({ name: shoppingItems.name, kind: shoppingItems.kind })
    .from(shoppingItems)
    .orderBy(shoppingItems.id)
    .all()
    .filter((i) => thing(i.name) === thing(name))
    .at(-1);
  return before?.kind ?? guessKind(name) ?? 'groceries';
}

/** The next date stamp of a day: the first note of it, or note 2, 3 and so on. */
export function nextStamp(db: SyncDb, day: string) {
  const last = db
    .select({ n: max(shoppingNotes.dayNumber) })
    .from(shoppingNotes)
    .where(eq(shoppingNotes.datedOn, day))
    .get();
  return { datedOn: day, dayNumber: (last?.n ?? 0) + 1 };
}
const begin = (db: SyncDb, name = '', now = Date.now()) =>
  db
    .insert(shoppingNotes)
    .values({ name, ...nextStamp(db, dayKey(new Date(now))) })
    .returning({ id: shoppingNotes.id })
    .get().id;
/** One written in advance takes the date of the day it is used. */
function stampAgain(db: SyncDb, note: Note, now: number) {
  const day = dayKey(new Date(now));
  if (note.datedOn === day) return;
  db.update(shoppingNotes).set(nextStamp(db, day)).where(eq(shoppingNotes.id, note.id)).run();
}

/** Writes one more thing, on a new paper when there is none yet. Gives the note it is on. */
export function writeItem(
  db: SyncDb,
  noteId: number | undefined,
  text: string,
  medicineId: number | null = null,
): number | undefined {
  const name = tidy(text);
  if (!name) return noteId;
  return db.transaction((tx) => {
    const id = noteId ?? begin(tx);
    const there = getNote(tx, id)?.items.some((i) => !i.got && thing(i.name) === thing(name));
    if (!there) {
      tx.insert(shoppingItems)
        .values({ noteId: id, name, medicineId, kind: kindOf(tx, name, medicineId) })
        .run();
    }
    return id;
  });
}
export function nameNote(db: SyncDb, noteId: number | undefined, text: string) {
  const name = tidy(text);
  if (noteId === undefined) return name ? begin(db, name) : undefined;
  db.update(shoppingNotes).set({ name }).where(eq(shoppingNotes.id, noteId)).run();
  return noteId;
}
/** The one begun for a festival or anything else, if there is one. */
export function noteFor(db: SyncDb, text: string): number | undefined {
  const name = tidy(text);
  return readAll(db).findLast(
    (n) => n.state !== 'done' && n.name.toLowerCase() === name.toLowerCase(),
  )?.id;
}
export const dropItem = (db: SyncDb, id: number) =>
  db.delete(shoppingItems).where(eq(shoppingItems.id, id)).run();
export const setKind = (db: SyncDb, id: number, kind: MoneyKind) =>
  db.update(shoppingItems).set({ kind }).where(eq(shoppingItems.id, id)).run();
export const deleteNote = (db: SyncDb, id: number) =>
  db.delete(shoppingNotes).where(eq(shoppingNotes.id, id)).run();

const setState = (db: SyncDb, id: number, state: Note['state']) =>
  db.update(shoppingNotes).set({ state }).where(eq(shoppingNotes.id, id)).run();

/** Takes this note along. False when another one is out already. */
export function goOut(db: SyncDb, id: number, now = Date.now()): boolean {
  return db.transaction((tx) => {
    const note = getNote(tx, id);
    if (note?.state !== 'waiting' || note.items.length === 0 || getActive(tx)) return false;
    stampAgain(tx, note, now);
    setState(tx, id, 'out');
    return true;
  });
}

/** Crosses it off as it goes into the bag, or takes that back. */
export function crossOff(db: SyncDb, itemId: number, got: boolean) {
  db.update(shoppingItems)
    .set({ got })
    .where(and(eq(shoppingItems.id, itemId), eq(shoppingItems.unpacked, false)))
    .run();
}

/**
 * Home with the bag. What wasn't bought goes on a note of the same name for the next time.
 * With an empty bag nobody went, so the note waits again.
 */
export function comeHome(db: SyncDb, id: number) {
  db.transaction((tx) => {
    const note = getNote(tx, id);
    if (note?.state !== 'out') return;
    if (inBag(note).length === 0) return void setState(tx, id, 'waiting');
    setState(tx, id, 'bag');
    const left = stillToGet(note);
    if (left.length === 0) return;
    const next = getNotes(tx).find(
      (n) => n.state === 'waiting' && n.name.toLowerCase() === note.name.toLowerCase(),
    );
    const nextId = next?.id ?? begin(tx, note.name);
    for (const { id: fromId, name, kind, medicineId } of left) {
      if (next?.items.some((i) => thing(i.name) === thing(name))) continue;
      tx.insert(shoppingItems).values({ noteId: nextId, name, kind, medicineId, fromId }).run();
    }
  });
}

/** "I'm home" was a slip. Only before anything is unpacked, and while no other note is out. */
export function goBackOut(db: SyncDb, id: number): boolean {
  return db.transaction((tx) => {
    const note = getNote(tx, id);
    if (note?.state !== 'bag' || note.items.some((i) => i.unpacked) || getActive(tx)) return false;
    const ids = note.items.map((i) => i.id);
    const carried = getNotes(tx).filter(
      (n) => n.state === 'waiting' && n.items.some((i) => i.fromId && ids.includes(i.fromId)),
    );
    tx.delete(shoppingItems).where(inArray(shoppingItems.fromId, ids)).run();
    for (const { id: nextId } of carried) {
      if (!getNote(tx, nextId)?.items.length) deleteNote(tx, nextId);
    }
    setState(tx, id, 'out');
    return true;
  });
}

/** A new pack of a medicine, on top of what is left. */
function addPack(db: SyncDb, medicineId: number, now: number) {
  const item = getStocks(db, dayKey(new Date(now))).find((s) => s.medicine.id === medicineId);
  if (!item) return;
  setCount(db, medicineId, { amount: item.left + item.stock.pack, guess: item.stock.guess }, now);
}

function unpack(db: SyncDb, items: readonly Item[], expenseId: number | null, now: number) {
  for (const { id, medicineId } of items) {
    db.update(shoppingItems)
      .set({ unpacked: true, expenseId })
      .where(eq(shoppingItems.id, id))
      .run();
    if (medicineId !== null) addPack(db, medicineId, now);
  }
}
const close = (db: SyncDb, id: number, now: number) =>
  db
    .update(shoppingNotes)
    .set({ state: 'done', doneOn: dayKey(new Date(now)) })
    .where(eq(shoppingNotes.id, id))
    .run();

/** Takes some things out of the bag. The note is finished with the last of them. */
function takeOut(
  db: SyncDb,
  noteId: number,
  ids: readonly number[],
  now: number,
  pay: (db: SyncDb, items: Item[]) => void,
) {
  db.transaction((tx) => {
    const note = getNote(tx, noteId);
    if (note?.state !== 'bag') return;
    const items = inBag(note).filter((i) => ids.includes(i.id));
    if (items.length === 0) return;
    pay(tx, items);
    if (inBag(note).length === items.length) close(tx, noteId, now);
  });
}

/** An expense for each thing. */
export function unpackEach(
  db: SyncDb,
  noteId: number,
  prices: ReadonlyMap<number, number>,
  now = Date.now(),
  /** What was kept aside for it, or null for everyday money. */
  envelopeId: number | null = null,
) {
  const day = dayKey(new Date(now));
  takeOut(db, noteId, [...prices.keys()], now, (tx, items) =>
    items.forEach((i) => {
      const amount = prices.get(i.id) ?? 0;
      unpack(tx, [i], addExpense(tx, { kind: i.kind, name: i.name, amount, day, envelopeId }), now);
    }),
  );
}

/** "Urad dal, Tomatoes and 3 more" */
export function nameBill(items: readonly Pick<Item, 'name'>[]): string {
  const names = items.map((i) => i.name.split(',')[0].trim());
  if (names.length === 1) return items[0].name;
  if (names.length < 4) return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
  return `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`;
}

/** One expense for everything on the same bill. */
export function unpackBill(
  db: SyncDb,
  noteId: number,
  ids: readonly number[],
  { amount, kind, envelopeId = null }: { amount: number; kind: MoneyKind; envelopeId?: number | null },
  now = Date.now(),
) {
  const day = dayKey(new Date(now));
  takeOut(db, noteId, ids, now, (tx, items) =>
    unpack(tx, items, addExpense(tx, { kind, name: nameBill(items), amount, day, envelopeId }), now),
  );
}

/** Without writing down what they cost. */
export const unpackFree = (db: SyncDb, noteId: number, now: number) => {
  const note = getNote(db, noteId);
  if (!note) return;
  const ids = inBag(note).map((i) => i.id);
  takeOut(db, noteId, ids, now, (tx, items) => unpack(tx, items, null, now));
};

const APPS = 'shopping.apps';
const MOST_APPS = 8;
/** The ones they have ordered from, the last one first. */
export const getApps = (db: SyncDb) => getValue(db, APPS, { names: [] as string[] }).names;

type Order = {
  app: string;
  amount: number;
  kind: MoneyKind;
  noteId?: number;
  ids: readonly number[];
  envelopeId?: number | null;
};

/**
 * One expense, named by the app, because the app keeps its own list. What they say they
 * ordered is crossed off, and kept as an old note of its own.
 */
export function placeOrder(db: SyncDb, { app, amount, kind, noteId, ids, envelopeId }: Order, now: number) {
  const name = tidy(app);
  const day = dayKey(new Date(now));
  db.transaction((tx) => {
    const expenseId = addExpense(tx, { kind, name, amount, day, envelopeId });
    const apps = getApps(tx).filter((a) => a.toLowerCase() !== name.toLowerCase());
    setValue(tx, APPS, { names: [name, ...apps].slice(0, MOST_APPS) });
    const note = noteId === undefined ? undefined : getNote(tx, noteId);
    const items = note?.state === 'waiting' ? note.items.filter((i) => ids.includes(i.id)) : [];
    if (!note || items.length === 0) return;
    const all = items.length === note.items.length;
    if (all) stampAgain(tx, note, now);
    const doneId = all ? note.id : begin(tx, note.name);
    for (const { id } of items) {
      tx.update(shoppingItems)
        .set({ noteId: doneId, got: true })
        .where(eq(shoppingItems.id, id))
        .run();
    }
    unpack(tx, items, expenseId, now);
    tx.update(shoppingNotes).set({ app: name }).where(eq(shoppingNotes.id, doneId)).run();
    close(tx, doneId, now);
  });
}

/** The same things on a fresh paper. */
export function writeAgain(db: SyncDb, id: number): number | undefined {
  return db.transaction((tx) => {
    const old = getNote(tx, id);
    if (!old) return undefined;
    const next = begin(tx, old.name);
    old.items.forEach((i) => writeItem(tx, next, i.name, i.medicineId));
    return next;
  });
}

export type Maybe = { name: string; why: string; medicineId: number | null };
const LATELY = 5;
const OFTEN = 3;
const MOST_MAYBE = 4;
const SOON = 7;

/** What someone at home would ask about before you leave. Nothing is written by itself. */
export function getForgotten(db: SyncDb, today: string): Maybe[] {
  const notes = getNotes(db);
  const open = notes.filter((n) => n.state !== 'done').flatMap((n) => n.items);
  const medicines = getStocks(db, today)
    .filter((s) => s.buyOn <= addDays(today, SOON))
    .filter((s) => !open.some((i) => i.medicineId === s.medicine.id && !i.unpacked))
    .map((s) => ({
      name: s.medicine.name,
      why: `${s.left} left, ${runsOut(s.lastDay, today)}`,
      medicineId: s.medicine.id,
    }));
  const lately = getOldNotes(db).slice(0, LATELY);
  const bought = lately.flatMap((n) => [
    ...new Set(n.items.filter((i) => i.got && i.medicineId === null).map((i) => thing(i.name))),
  ]);
  const often = [...new Set(bought)]
    .filter((t) => bought.filter((b) => b === t).length >= OFTEN)
    .filter((t) => !open.some((i) => thing(i.name) === t && !i.unpacked))
    .map((t) => ({
      name: lately.flatMap((n) => n.items).find((i) => thing(i.name) === t)?.name ?? t,
      why: `On ${bought.filter((b) => b === t).length} of your last ${lately.length} notes`,
      medicineId: null,
    }));
  return [...medicines, ...often].slice(0, MOST_MAYBE);
}

type Stamp = Pick<Note, 'datedOn' | 'dayNumber'>;
/** "2 January 2027", and "2 January 2027, note 2" for the next one that day. */
export const stampOf = ({ datedOn, dayNumber }: Stamp) =>
  `${formatDay(datedOn)} ${datedOn.slice(0, 4)}${dayNumber > 1 ? `, note ${dayNumber}` : ''}`;
/** Its own name, or else its date. */
export const titleOf = (note: Pick<Note, 'name'> & Stamp) => note.name || stampOf(note);
export const countThings = (n: number) => `${n} ${n === 1 ? 'thing' : 'things'}`;

/** What whoever is going still has to get. Medicines are private, so only when asked for. */
export const itemsToSend = (note: Note, medicines: boolean) =>
  stillToGet(note).filter((i) => medicines || i.medicineId === null);

export type ShoppingNow = {
  state: 'out' | 'bag' | 'waiting';
  id: number | null;
  title: string;
  line: string;
};

/** What the hall says: the note that is out, bags to unpack, and what is waiting to be bought. */
export function getShoppingNow(db: SyncDb): ShoppingNow[] {
  const notes = getNotes(db).filter((n) => n.items.length > 0);
  const waiting = notes.filter((n) => n.state === 'waiting');
  const many = waiting.length > 1;
  const count = waiting.reduce((sum, n) => sum + n.items.length, 0);
  return [
    ...notes
      .filter((n) => n.state === 'out')
      .map((n): ShoppingNow => {
        const left = stillToGet(n).length;
        return {
          state: 'out',
          id: n.id,
          title: 'You’re out shopping',
          line: left === 0 ? 'You have everything' : `${left} more to get`,
        };
      }),
    ...notes
      .filter((n) => n.state === 'bag')
      .map((n): ShoppingNow => ({
        state: 'bag',
        id: n.id,
        title: 'Unpack your bag',
        line: `${countThings(inBag(n).length)} to write down`,
      })),
    ...(waiting.length > 0
      ? [
          {
            state: 'waiting' as const,
            id: many ? null : waiting[0].id,
            title: many ? `${waiting.length} shopping notes` : 'Your shopping note',
            line: `${countThings(count)} to buy`,
          },
        ]
      : []),
  ];
}
