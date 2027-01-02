import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getHall } from '@/features/hall/today';
import { deleteMedicine, type MedicineInput } from '@/features/health/medicines';
import { getStocks, saveWithStock } from '@/features/health/stock';
import { getEnvelopes } from '@/features/money/envelopes';
import { savePlan } from '@/features/money/plan';
import { deleteExpense } from '@/features/money/money';
import { expenses } from '@/features/money/schema';
import {
  comeHome,
  crossOff,
  deleteNote,
  getActive,
  getApps,
  getForgotten,
  getNote,
  getNotes,
  getOldNotes,
  goBackOut,
  goOut,
  inBag,
  itemsToSend,
  nameBill,
  nameNote,
  noteFor,
  placeOrder,
  setKind,
  stampOf,
  stillToGet,
  titleOf,
  totalOf,
  unpackBill,
  unpackEach,
  unpackFree,
  writeAgain,
  writeItem,
} from '@/features/shopping/notes';
import { shoppingNotes } from '@/features/shopping/schema';
import { timeOn } from '@/shared/lib/dates';

import { createTestDb } from './db';

vi.mock('react-native', () => ({}));

const SAT = '2027-01-02';
const NOW = timeOn(SAT, 600);
let db: ReturnType<typeof createTestDb>;
beforeEach(() => {
  db = createTestDb();
});

const write = (...names: string[]) => {
  let id: number | undefined;
  names.forEach((n) => (id = writeItem(db, id, n)));
  return id!;
};
const note = (id: number) => getNote(db, id)!;
const itemOf = (id: number, name: string) =>
  note(id).items.find((i) => i.name.toLowerCase().startsWith(name.toLowerCase()))!;
const take = (id: number, ...names: string[]) => {
  goOut(db, id);
  names.forEach((n) => crossOff(db, itemOf(id, n).id, true));
};
const spent = () =>
  db
    .select()
    .from(expenses)
    .all()
    .map((e) => [e.name, e.amount / 100, e.kind]);
/** Goes out, buys all of it and comes home. */
const buy = (id: number) => {
  take(id, ...note(id).items.map((i) => i.name));
  comeHome(db, id);
};

describe('writing notes', () => {
  it('keeps as many as they like in advance', () => {
    const a = write('Rice, 10 kg', ' Tomatoes ', '', 'rice');
    const b = write('Camphor');
    nameNote(db, b, ' Pooja  things ');
    expect(getNotes(db).map((n) => [n.name, n.items.map((i) => i.name)])).toEqual([
      ['', ['Rice, 10 kg', 'Tomatoes']],
      ['Pooja things', ['Camphor']],
    ]);
    deleteNote(db, a);
    expect(getNotes(db)).toHaveLength(1);
  });
  it('starts a note by its name too, but never for nothing', () => {
    expect(writeItem(db, undefined, '  ')).toBeUndefined();
    expect(nameNote(db, undefined, ' ')).toBeUndefined();
    expect(note(nameNote(db, undefined, 'Monthly')!).name).toBe('Monthly');
  });
});

describe('the date on a note', () => {
  const on = (day: string) => vi.useFakeTimers({ now: timeOn(day, 600) });
  afterEach(() => vi.useRealTimers());
  const stamps = () => getNotes(db).map(stampOf);

  it('is the day it was written, with a number from the second one', () => {
    on(SAT);
    write('Rice');
    write('Soap');
    on('2027-01-03');
    write('Milk');
    expect(stamps()).toEqual(['2 January 2027', '2 January 2027, note 2', '3 January 2027']);
  });
  it('becomes the day they go out', () => {
    on(SAT);
    const early = write('Rice');
    on('2027-01-05');
    write('Soap');
    goOut(db, early);
    expect(stampOf(note(early))).toBe('5 January 2027, note 2');
  });
  it('stays when they go out the same day', () => {
    on(SAT);
    const first = write('Rice');
    write('Soap');
    goOut(db, first);
    expect(stamps()).toEqual(['2 January 2027', '2 January 2027, note 2']);
  });
  it('is under its name, when it has one', () => {
    on(SAT);
    const id = nameNote(db, undefined, 'Pooja')!;
    expect([titleOf(note(id)), stampOf(note(id))]).toEqual(['Pooja', '2 January 2027']);
    expect(titleOf(note(write('Rice')))).toBe('2 January 2027, note 2');
  });
});

describe('going out', () => {
  it('has one note out at a time', () => {
    const a = write('Rice');
    const b = write('Soap');
    expect(goOut(db, a)).toBe(true);
    expect(goOut(db, b)).toBe(false);
    expect(getActive(db)?.id).toBe(a);
    // Even if something forgot to ask first.
    expect(() => db.update(shoppingNotes).set({ state: 'out' }).run()).toThrow();
    buy(a);
    expect(goOut(db, b)).toBe(true);
  });
  it('needs something on the note', () => {
    expect(goOut(db, nameNote(db, undefined, 'Empty')!)).toBe(false);
  });
  it('crosses things off into the bag, and takes that back', () => {
    const id = write('Rice', 'Soap');
    take(id, 'Rice', 'Soap');
    crossOff(db, itemOf(id, 'Soap').id, false);
    expect([inBag(note(id)).length, stillToGet(note(id)).length]).toEqual([1, 1]);
    expect(spent()).toEqual([]);
  });
  it('waits again when nobody went after all', () => {
    const id = write('Rice');
    goOut(db, id);
    comeHome(db, id);
    expect(note(id).state).toBe('waiting');
  });
});

describe('coming home', () => {
  it('puts what wasn’t bought on a note of the same name', () => {
    const id = write('Rice', 'Soap', 'Eggs');
    const themed = writeItem(db, nameNote(db, undefined, 'Pooja'), 'Camphor')!;
    take(id, 'Rice');
    comeHome(db, id);
    const next = getNotes(db).find((n) => n.state === 'waiting' && n.name === '')!;
    expect(next.items.map((i) => i.name)).toEqual(['Soap', 'Eggs']);
    expect(note(themed).items).toHaveLength(1);
    // It is still on the old one, as not bought.
    expect(stillToGet(note(id))).toHaveLength(2);
  });
  it('adds to the next note if there is one, without writing a thing twice', () => {
    const id = write('Soap', 'Rice');
    const next = write('soap, 2');
    take(id, 'Rice');
    comeHome(db, id);
    expect(note(next).items.map((i) => i.name)).toEqual(['soap, 2']);
  });
  it('can be taken back before anything is unpacked', () => {
    const id = write('Rice', 'Soap');
    take(id, 'Rice');
    comeHome(db, id);
    expect(goBackOut(db, id)).toBe(true);
    expect(getNotes(db)).toHaveLength(1);
    expect(note(id)).toMatchObject({ state: 'out' });
    comeHome(db, id);
    const other = write('Milk');
    goOut(db, other);
    expect(goBackOut(db, id)).toBe(false);
  });
});

describe('unpacking', () => {
  it('writes an expense for each thing, or for a bill, from the same bag', () => {
    const id = write('Rice, 10 kg', 'Urad dal', 'Tomatoes', 'Soap');
    buy(id);
    unpackEach(db, id, new Map([[itemOf(id, 'Rice').id, 65000]]), NOW);
    expect(note(id).state).toBe('bag');
    const ids = ['Urad', 'Tomatoes'].map((n) => itemOf(id, n).id);
    unpackBill(db, id, ids, { amount: 19000, kind: 'groceries' }, NOW);
    expect(inBag(note(id)).map((i) => i.name)).toEqual(['Soap']);
    unpackEach(db, id, new Map([[itemOf(id, 'Soap').id, 8000]]), NOW);
    expect(spent()).toEqual([
      ['Rice, 10 kg', 650, 'groceries'],
      ['Urad dal and Tomatoes', 190, 'groceries'],
      ['Soap', 80, 'groceries'],
    ]);
    expect(note(id)).toMatchObject({ state: 'done', doneOn: SAT });
    expect(totalOf(note(id))).toBe(92000);
  });
  it('never writes the same thing twice', () => {
    const id = write('Rice', 'Soap');
    buy(id);
    const prices = new Map([[itemOf(id, 'Rice').id, 5000]]);
    unpackEach(db, id, prices, NOW);
    unpackEach(db, id, prices, NOW);
    expect(spent()).toHaveLength(1);
  });
  it('can empty the bag without any price', () => {
    const id = write('Rice');
    buy(id);
    unpackFree(db, id, NOW);
    expect([note(id).state, spent()]).toEqual(['done', []]);
  });
  it('remembers what a thing was for', () => {
    const id = write('Bulb');
    setKind(db, itemOf(id, 'Bulb').id, 'home');
    expect(itemOf(write('bulb, 2'), 'bulb').kind).toBe('home');
  });
  it('keeps the note when its expense is deleted, and the expense when the note is', () => {
    const id = write('Rice');
    buy(id);
    unpackEach(db, id, new Map([[itemOf(id, 'Rice').id, 5000]]), NOW);
    deleteExpense(db, itemOf(id, 'Rice').expenseId!);
    expect(totalOf(note(id))).toBe(0);
    const again = write('Soap');
    buy(again);
    unpackEach(db, again, new Map([[itemOf(again, 'Soap').id, 100]]), NOW);
    deleteNote(db, again);
    expect(spent()).toHaveLength(1);
  });
  it('names a bill by what is on it', () => {
    const bill = (...names: string[]) => nameBill(names.map((name) => ({ name })));
    expect(bill('Rice, 10 kg')).toBe('Rice, 10 kg');
    expect(bill('Rice, 10 kg', 'Dal, 1 kg', 'Oil')).toBe('Rice, Dal and Oil');
    expect(bill('A', 'B', 'C', 'D')).toBe('A, B and 2 more');
  });
});

describe('ordering', () => {
  const order = { app: ' Some app ', amount: 82000, kind: 'groceries' as const };
  it('needs only how much and where', () => {
    placeOrder(db, { ...order, ids: [] }, NOW);
    placeOrder(db, { ...order, app: 'Other', ids: [] }, NOW);
    placeOrder(db, { ...order, app: 'some APP', ids: [] }, NOW);
    expect(spent()[0]).toEqual(['Some app', 820, 'groceries']);
    expect(getApps(db)).toEqual(['some APP', 'Other']);
    expect(getNotes(db)).toEqual([]);
  });
  it('crosses off what was ordered and leaves the rest', () => {
    const id = write('Rice', 'Soap', 'Eggs');
    const ids = [itemOf(id, 'Soap').id];
    placeOrder(db, { ...order, noteId: id, ids }, NOW);
    expect(note(id).items.map((i) => i.name)).toEqual(['Rice', 'Eggs']);
    const [old] = getOldNotes(db);
    expect(old).toMatchObject({ app: 'Some app', items: [{ name: 'Soap', got: true }] });
    expect(totalOf(old)).toBe(82000);
    placeOrder(db, { ...order, noteId: id, ids: note(id).items.map((i) => i.id) }, NOW);
    expect(note(id).state).toBe('done');
  });
});

describe('a festival', () => {
  it('has one note, and is paid from what was kept aside for it', () => {
    savePlan(
      db,
      { start: '2027-01-01', end: '2027-01-31' },
      [{ name: 'Sankranti', amount: 600_000, many: true, occasionId: null }],
      2_000_000,
    );
    expect(noteFor(db, 'Sankranti')).toBeUndefined();
    const id = nameNote(db, undefined, 'Sankranti')!;
    writeItem(db, id, 'Flowers');
    writeItem(db, id, 'Rangoli');
    writeItem(db, id, 'Clothes');
    expect(noteFor(db, 'sankranti')).toBe(id);
    const jan = { start: '2027-01-01', end: '2027-01-31' };
    const envelope = () => getEnvelopes(db, jan)[0];
    buy(id);
    unpackEach(db, id, new Map([[itemOf(id, 'Flowers').id, 20_000]]), NOW, envelope().id);
    const rest = { amount: 100_000, kind: 'shopping', envelopeId: envelope().id } as const;
    unpackBill(db, id, [itemOf(id, 'Rangoli').id, itemOf(id, 'Clothes').id], rest, NOW);
    expect(envelope().used).toBe(120_000);
    expect(noteFor(db, 'Sankranti')).toBeUndefined();
  });
});

describe('medicines', () => {
  const thyroid: MedicineInput = {
    name: 'Thyroid',
    dose: '1 tablet',
    issueId: null,
    food: 'before',
    startsOn: SAT,
    endsOn: null,
    daysMask: 127,
    remind: true,
    times: [390],
  };
  const stock = { amount: 2, guess: false, pack: 120, each: 1, daysBefore: 2 };
  it('are asked about when low, and buying one adds a pack', () => {
    const medicineId = saveWithStock(db, thyroid, stock, NOW);
    expect(getForgotten(db, SAT)).toMatchObject([{ name: 'Thyroid', medicineId }]);
    const id = writeItem(db, write('Rice'), 'Thyroid', medicineId)!;
    expect(getForgotten(db, SAT)).toEqual([]);
    expect(itemsToSend(note(id), false).map((i) => i.name)).toEqual(['Rice']);
    expect(itemsToSend(note(id), true).map((i) => i.name)).toEqual(['Rice', 'Thyroid']);
    buy(id);
    unpackEach(db, id, new Map([[itemOf(id, 'Thyroid').id, 22000]]), NOW);
    expect(spent()).toEqual([['Thyroid', 220, 'health']]);
    expect(getStocks(db, SAT)[0].left).toBe(122);
    deleteMedicine(db, medicineId);
    expect(itemOf(id, 'Thyroid').medicineId).toBeNull();
  });
});

describe('old notes', () => {
  it('can be written again, and what is often bought is asked about', () => {
    for (let i = 0; i < 3; i++) {
      const id = write('Eggs, 12', `Other ${i}`);
      buy(id);
      unpackFree(db, id, NOW);
    }
    expect(getForgotten(db, SAT)).toMatchObject([
      { name: 'Eggs, 12', why: 'On 3 of your last 3 notes' },
    ]);
    const next = writeAgain(db, getOldNotes(db)[0].id)!;
    expect(note(next)).toMatchObject({ state: 'waiting', items: [{ got: false }, { got: false }] });
    expect(getForgotten(db, SAT)).toEqual([]);
  });
});

describe('the hall', () => {
  it('says what is out, in a bag or waiting, never what is on it', () => {
    const a = write('Secret');
    expect(getHall(db, NOW).shopping).toMatchObject([
      { state: 'waiting', id: a, line: '1 thing to buy' },
    ]);
    write('Soap');
    goOut(db, a);
    expect(getHall(db, NOW).shopping.map((s) => s.state)).toEqual(['out', 'waiting']);
    crossOff(db, itemOf(a, 'Secret').id, true);
    comeHome(db, a);
    const { shopping } = getHall(db, NOW);
    expect(shopping.map((s) => s.state)).toEqual(['bag', 'waiting']);
    expect(JSON.stringify(shopping)).not.toContain('Secret');
  });
});
