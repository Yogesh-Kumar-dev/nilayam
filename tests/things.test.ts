import { beforeEach, describe, expect, it, vi } from 'vitest';

import { catalogue, doneWord, findKnown, pictureOf, recognise } from '@/features/household/catalogue';
import { finishChore, getChore, saveChore } from '@/features/household/chores';
import { box, pictures } from '@/features/household/pictures';
import {
  deleteThing,
  describeDue,
  finishDue,
  getCards,
  getDetails,
  getDue,
  getDues,
  getPast,
  getThing,
  isSoon,
  nextDueDate,
  saveDue,
  saveThing,
  type DueInput,
  type ThingInput,
} from '@/features/household/things';
import { planReminders, waitingAlarms } from '@/features/reminders/plan';
import { changeReminderSettings } from '@/features/reminders/settings';
import { acknowledge, snooze } from '@/features/reminders/snoozes';
import { timeOn } from '@/shared/lib/dates';
import { formatRupees } from '@/shared/lib/money';

import { createTestDb } from './db';

vi.mock('@/shared/alarms/device', () => ({ isSupported: true }));

const TODAY = '2026-12-31';
const NOW = timeOn(TODAY, 600);
const thing = (o: Partial<ThingInput> = {}): ThingInput => ({
  kind: 'vehicle',
  picture: 'car',
  name: 'Swift',
  insideId: null,
  ...o,
});
const due = (o: Partial<DueInput> = {}): DueInput => ({
  name: 'Insurance',
  endsOn: '2027-01-12',
  everyMonths: 12,
  notices: 13,
  knock: false,
  note: '',
  ...o,
});

let db: ReturnType<typeof createTestDb>;
beforeEach(() => {
  db = createTestDb();
});

describe('pictures', () => {
  it('are used by the catalogue, every one', () => {
    expect(catalogue.map((k) => k.key).sort()).toEqual(Object.keys(pictures).sort());
  });

  it('are found from the words people use', () => {
    const keys = ['Dad’s old car', 'Royal Enfield Bullet', 'Kitchen RO', 'bikes', 'Water heater'].map(
      (name) => recognise(name)?.key,
    );
    expect(keys).toEqual(['car', 'motorbike', 'purifier', 'motorbike', 'geyser']);
  });

  it('are not guessed from part of a word', () => {
    expect(['Carpet', 'Bedsheet', 'Aquarium', 'Fancy lamp'].map(recognise)).toEqual(
      [undefined, undefined, undefined, undefined],
    );
  });

  it('fall back to a box with the first letter', () => {
    expect(pictureOf({ picture: null, name: 'aquarium' })).toBe(box('A'));
    expect(pictureOf({ picture: null, name: '<b>' })).toBe(box(''));
    expect(pictureOf({ picture: 'not-drawn-anymore', name: 'My car' })).toBe(pictures.car);
    expect(pictureOf({ picture: 'cycle', name: 'My car' })).toBe(pictures.cycle);
  });

  it('are searched as someone types', () => {
    expect(findKnown('wa').map((k) => k.key)).toEqual(['washing-machine', 'purifier', 'geyser', 'watch']);
    expect(findKnown('')).toHaveLength(catalogue.length);
    expect(findKnown('zzz')).toEqual([]);
  });
});

describe('what is due', () => {
  it('says when in the plainest way', () => {
    const say = (endsOn: string, name = 'Insurance') => describeDue({ name, endsOn }, TODAY);
    expect(say('2026-12-28')).toBe('Insurance 3 days late');
    expect(say(TODAY)).toBe('Insurance today');
    expect(say('2027-01-12')).toBe('Insurance in 12 days');
    expect(say('2027-01-28')).toBe('Insurance in 4 weeks');
    expect(say('2027-04-30')).toBe('Insurance in April');
    expect(say('2028-05-01', 'Warranty')).toBe('Warranty ends in 2028');
    expect(say('2026-05-01', 'Warranty')).toBe('Warranty ended');
    expect(isSoon({ name: 'Insurance', endsOn: '2027-01-14' }, TODAY)).toBe(true);
    expect(isSoon({ name: 'Warranty', endsOn: '2027-01-01' }, TODAY)).toBe(false);
  });

  it('has the right word on its button', () => {
    expect(['Car insurance', 'PUC', 'Property tax', 'Oil change', 'Warranty'].map(doneWord)).toEqual([
      'Renewed', 'Renewed', 'Paid', 'Done', null,
    ]);
  });

  it('is next counted from the date it was due, unless that has passed too', () => {
    expect(nextDueDate('2027-01-12', 12, TODAY)).toBe('2028-01-12');
    expect(nextDueDate('2026-12-01', 12, TODAY)).toBe('2027-12-01');
    expect(nextDueDate('2025-06-01', 12, TODAY)).toBe('2027-12-31');
    expect(nextDueDate('2027-08-31', 6, '2027-08-30')).toBe('2028-02-29');
  });

  it('moves on when it is dealt with, and stays in the history', () => {
    const id = saveThing(db, thing(), [], [due(), due({ name: 'Service', everyMonths: null })]);
    const [service, insurance] = getDues(db, id).sort((a, b) => b.name.localeCompare(a.name));
    finishDue(db, insurance, { name: 'Insurance', day: TODAY, cost: 980000, note: '', kind: null }, '2028-01-12');
    finishDue(db, service, { name: 'Service', day: '2026-12-30', cost: null, note: 'Oil', kind: null }, null);
    expect(getDues(db, id).map((d) => [d.name, d.endsOn])).toEqual([['Insurance', '2028-01-12']]);
    expect(getPast(db, id).map((p) => [p.name, p.cost])).toEqual([['Insurance', 980000], ['Service', null]]);
  });
});

describe('things', () => {
  it('keep only the details that were filled in', () => {
    const id = saveThing(db, thing(), [{ label: 'Number plate', value: ' KA 01 ' }, { label: 'Colour', value: ' ' }], []);
    expect(getDetails(db, id).map((d) => d.value)).toEqual(['KA 01']);
    saveThing(db, thing({ name: 'Swift VXi' }), [], [], id);
    expect(getDetails(db, id)).toEqual([]);
    expect(getThing(db, id)?.name).toBe('Swift VXi');
  });

  it('come soonest due first, ignoring warranties that ended', () => {
    saveThing(db, thing({ name: 'A' }), [], [due({ name: 'Warranty', endsOn: '2026-01-01' })]);
    saveThing(db, thing({ name: 'B' }), [], [due({ endsOn: '2027-04-01' })]);
    saveThing(db, thing({ name: 'C' }), [], [due({ endsOn: '2026-12-01' })]);
    expect(getCards(db, TODAY).map((c) => c.name)).toEqual(['C', 'B', 'A']);
  });

  it('leave their chores and what was inside them behind when deleted', () => {
    const home = saveThing(db, thing({ kind: 'home', picture: 'flat', name: 'Flat' }), [], [due()]);
    const fridge = saveThing(db, thing({ kind: 'appliance', name: 'Fridge', insideId: home }), [], []);
    saveChore(db, {
      name: 'Sweep', startsOn: TODAY, minuteOfDay: 540, unit: 'day', every: 1, minutes: 10, ring: 'alarm', thingId: home,
    });
    finishChore(db, 1, TODAY, 'done', NOW);
    expect(getPast(db, home).map((p) => [p.id, p.name, p.day])).toEqual([[null, 'Sweep', TODAY]]);
    deleteThing(db, home);
    expect(getChore(db, 1)?.thingId).toBeNull();
    expect(getThing(db, fridge)?.insideId).toBeNull();
    expect(getDues(db, home)).toEqual([]);
  });
});

describe('reminders about things', () => {
  const plan = (now = NOW) => planReminders(db, now).filter((r) => r.id.startsWith('due:'));

  it('come at 9 on each chosen day that is still ahead', () => {
    saveThing(db, thing(), [], [due({ note: 'or at 30,000 km' })]);
    expect(plan().map((r) => [r.title, r.body, r.at])).toEqual([
      ['Insurance is due in a week', 'Swift, or at 30,000 km', timeOn('2027-01-05', 540)],
      ['Insurance is due today', 'Swift, or at 30,000 km', timeOn('2027-01-12', 540)],
    ]);
    changeReminderSettings(db, { dates: false });
    expect(plan()).toEqual([]);
  });

  it('say a warranty ends', () => {
    saveThing(db, thing(), [], [due({ name: 'Warranty', notices: 2 })]);
    expect(plan()[0].title).toBe('Warranty ends tomorrow');
  });

  it('knock only on the day, until someone answers', () => {
    const id = saveThing(db, thing(), [], []);
    saveDue(db, id, due({ knock: true }));
    expect(plan().map((r) => r.alarm?.kind)).toEqual([undefined, 'due']);
    const alarm = plan()[1].id;
    const ringing = timeOn('2027-01-12', 543);
    expect(waitingAlarms(db, ringing)).toEqual([alarm]);
    snooze(db, alarm, ringing + 600_000);
    expect(plan(ringing)[0].at).toBe(ringing + 600_000);
    acknowledge(db, alarm);
    expect(waitingAlarms(db, ringing)).toEqual([]);
    expect(getDue(db, 1)?.endsOn).toBe('2027-01-12');
  });
});

it('writes rupees the Indian way', () => {
  expect([0, 95000, 420000, 12450000, 1234567850].map(formatRupees)).toEqual([
    '₹0', '₹950', '₹4,200', '₹1,24,500', '₹1,23,45,678.50',
  ]);
});
