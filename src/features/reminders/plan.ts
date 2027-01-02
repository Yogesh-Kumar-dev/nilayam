import { gte } from 'drizzle-orm';

import { OCCASION_MINUTE } from '@/features/devotion/constants';
import { getOccasions } from '@/features/devotion/occasions';
import { getReadings } from '@/features/devotion/readings';
import { getBirthdayGifts } from '@/features/family/notes';
import { doseLogs, waterGlasses } from '@/features/health/schema';
import { foodLabels } from '@/features/health/labels';
import { dosesOn, getMedicines, isFinished, type Dose } from '@/features/health/medicines';
import { getStocks, runsOut } from '@/features/health/stock';
import { countGlasses, waterTimes } from '@/features/health/water';
import { getChores, nextAfter, type Chore } from '@/features/household/chores';
import { DUE_NOTICES, NOTICES } from '@/features/household/constants';
import { describeYears, getShownDates, nextOn } from '@/features/household/dates';
import { getAllDues, willRenew } from '@/features/household/things';
import { getMenu, getSendSettings, isSent } from '@/features/meals/plan/menu';
import { getTable } from '@/features/meals/table';
import { getSetBudget } from '@/features/money/money';
import { getMoneySettings, monthOf } from '@/features/money/months';
import { daysOf, getRegulars } from '@/features/money/regulars';
import { getEnding } from '@/features/papers/papers';
import type { SyncDb } from '@/shared/db/types';
import type { AlarmButton, AlarmKind, AlarmPlan, RingMode } from '@/shared/alarms/types';
import { addDays, dayKey, formatSpan, formatTime, minuteOf, timeOn } from '@/shared/lib/dates';
import type { Reminder } from '@/shared/notifications/types';
import { getCooks } from '@/shared/profile/cook';
import { getDiet } from '@/shared/profile/diet';

import type { Ring } from './constants';
import { getReminderSettings, getWaterSettings, type ReminderSettings } from './settings';
import { getSnoozes } from './snoozes';

// Android keeps at most 500 alarms for an app, so each kind has a share. The plan
// is renewed whenever the app opens or a notification button is used.
const DOSE_DAYS = 60;
const MAX_DOSE_REMINDERS = 300;
/** It asks again each morning until they have bought more. */
const REFILL_DAYS = 7;
const WATER_DAYS = 7;
const MAX_DATE_REMINDERS = 100;
const MAX_DUE_REMINDERS = 60;
/** Reminders about things come in the morning, with time left to act on them. */
const DUE_MINUTE = 9 * 60;
const BILL_DAYS = 60;
const MAX_BILL_REMINDERS = 30;
const EXPENSE_DAYS = 30;
const MEAL_DAYS = 14;
const READING_DAYS = 14;
const GIFT_DAYS = 14;
const CHORE_DAYS = 60;
const MAX_CHORE_REMINDERS = 100;
/** A chore nobody finished comes back at its time on this many more days. */
const CHORE_RETRIES = 3;
/** An alarm can still be ringing, or due to ring again, for this long. */
const STILL_RINGING_MS = 20 * 60_000;

const minuteMs = 60_000;

const buttons: Record<AlarmKind, AlarmButton[]> = {
  chore: [
    { action: 'start', label: 'Start now' },
    { action: 'snooze', label: 'In 10 min' },
    { action: 'skip', label: 'Skip' },
  ],
  check: [
    { action: 'done', label: 'Yes, it’s done' },
    { action: 'more10', label: '10 more min' },
  ],
  medicine: [
    { action: 'taken', label: 'Taken' },
    { action: 'snooze', label: 'In 10 min' },
    { action: 'skip', label: 'Skip' },
  ],
  due: [
    { action: 'snooze', label: 'In 10 min' },
    { action: 'skip', label: 'Got it' },
  ],
  water: [
    { action: 'drank', label: 'I drank it' },
    { action: 'snooze', label: 'In 10 min' },
  ],
};

const alarmFor = (kind: AlarmKind, ring: RingMode, { vibrate, deity }: ReminderSettings): AlarmPlan => ({
  kind,
  ring,
  vibrate,
  face: deity,
  buttons: buttons[kind],
});

/** Quiet hours can run past midnight. */
export function ringAt(at: number, ring: Ring, s: ReminderSettings): RingMode {
  if (!s.quiet || s.quietFrom === s.quietTo) return ring;
  const minute = minuteOf(at);
  const inside =
    s.quietFrom < s.quietTo
      ? minute >= s.quietFrom && minute < s.quietTo
      : minute >= s.quietFrom || minute < s.quietTo;
  return inside ? 'quiet' : ring;
}

const doseText = (d: Dose) =>
  `${d.name}, ${d.dose}${d.food === 'any' ? '' : ` ${foodLabels[d.food].toLowerCase()}`}`;

/** Doses still waiting at one time of one day. They share a notification. */
export const waitingAt = (doses: readonly Dose[], minuteOfDay: number) =>
  doses.filter((d) => d.outcome === null && d.minuteOfDay === minuteOfDay);

function planDoses(db: SyncDb, now: number, canRing: boolean): Reminder[] {
  const settings = getReminderSettings(db);
  const { medicines: on, medicineRing, again, showNames } = settings;
  if (!on) return [];
  const rings = canRing && medicineRing !== 'notify';
  const snoozed = getSnoozes(db);

  const today = dayKey(new Date(now));
  const all = getMedicines(db).filter((m) => m.remind && !isFinished(m, today));
  if (all.length === 0) return [];
  const logs = db.select().from(doseLogs).where(gte(doseLogs.day, today)).all();

  const reminders: Reminder[] = [];
  let day = today;
  for (let i = 0; i < DOSE_DAYS && reminders.length < MAX_DOSE_REMINDERS; i++) {
    const doses = dosesOn(all, logs, day);
    for (const minute of new Set(doses.map((d) => d.minuteOfDay))) {
      const waiting = waitingAt(doses, minute);
      if (waiting.length === 0) continue;
      const one = waiting.length === 1;
      const names = waiting.map(doseText).join('\n');
      const id = `dose:${day}:${minute}`;
      const at = (rings && snoozed.get(id)) || timeOn(day, minute);

      if (at > now - (rings ? STILL_RINGING_MS : 0)) {
        reminders.push({
          id,
          at,
          title: one ? 'Time for your medicine' : 'Time for your medicines',
          body: showNames ? names : `${waiting.length} to take now`,
          category: 'dose',
          urgent: true,
          ...(rings && { alarm: alarmFor('medicine', medicineRing, settings) }),
        });
      }
      // An alarm comes back by itself.
      if (!rings && again > 0 && at + again * minuteMs > now) {
        reminders.push({
          id: `late:${day}:${minute}`,
          at: at + again * minuteMs,
          title: `Still waiting: ${formatTime(minute)} ${one ? 'medicine' : 'medicines'}`,
          body: showNames ? names : `Mark ${one ? 'it' : 'them'} as taken, or skip ${one ? 'it' : 'them'}`,
          category: 'late',
          urgent: true,
        });
      }
    }
    day = addDays(day, 1);
  }

  // `day` is now the first one without reminders. Say so instead of going quiet.
  const goesOn = all.some((m) => !isFinished(m, day));
  if (goesOn) {
    reminders.push({
      id: 'renew',
      at: timeOn(addDays(day, -1), 21 * 60),
      title: 'Open Nilayam to keep your medicine reminders',
      body: 'They stop after today unless you open the app',
      category: 'plain',
      urgent: false,
    });
  }
  return reminders;
}

/** Buying more of an ongoing medicine, and counting one that was only judged by eye. */
function planRefills(db: SyncDb, now: number): Reminder[] {
  const { medicines: on, showNames } = getReminderSettings(db);
  if (!on) return [];
  const today = dayKey(new Date(now));
  const mornings = new Map<string, { buy: [string, string | null][]; count: string[] }>();
  for (const { medicine, stock, buyOn, askOn, lastDay } of getStocks(db, today)) {
    const first = askOn && askOn < buyOn ? askOn : buyOn;
    const from = first > today ? first : today;
    for (let i = 0; i < REFILL_DAYS; i++) {
      const day = addDays(from, i);
      if (stock.quietOn === day) continue;
      const about = mornings.get(day) ?? { buy: [], count: [] };
      if (day >= buyOn) about.buy.push([medicine.name, lastDay]);
      else about.count.push(medicine.name);
      mornings.set(day, about);
    }
  }
  return [...mornings]
    .flatMap(([day, { buy, count }]): Reminder[] => {
      const at = timeOn(day, DUE_MINUTE);
      return [
        ...(buy.length > 0
          ? [
              {
                id: `refill:${day}`,
                at,
                title: 'Time to buy more medicine',
                body: showNames
                  ? buy.map(([name, last]) => `${name} ${runsOut(last, day)}`).join('\n')
                  : buy.length === 1
                    ? `One of your medicines ${runsOut(buy[0][1], day)}`
                    : `${buy.length} of your medicines are running low`,
                category: 'refill' as const,
                urgent: false,
              },
            ]
          : []),
        ...(count.length > 0
          ? [
              {
                id: `count:${day}`,
                at,
                title: 'How many are left?',
                body: showNames
                  ? `Count once: ${count.join(', ')}`
                  : 'One of your medicines may be getting low. Take a quick look.',
                category: 'plain' as const,
                urgent: false,
              },
            ]
          : []),
      ];
    })
    .filter((r) => r.at > now);
}

function planDates(db: SyncDb, now: number): Reminder[] {
  if (!getReminderSettings(db).dates) return [];
  const today = dayKey(new Date(now));

  return getShownDates(db)
    .flatMap((date) => {
      const what =
        date.kind === 'other'
          ? date.name
          : `${date.name}’s ${date.kind === 'birthday' ? 'birthday' : 'anniversary'}`;
      return NOTICES.filter(({ bit }) => date.notices & bit).flatMap(({ days }) => {
        // The notice for the next one may have passed, so look at the one after too.
        const first = nextOn(date, today);
        return [first, nextOn(date, addDays(first, 1))]
          .map((on) => ({
            id: `date:${date.id}:${on}:${days}`,
            at: timeOn(addDays(on, -days), date.minuteOfDay),
            title:
              date.kind === 'remembrance'
                ? `Remembering ${date.name}${days === 0 ? ' today' : days === 1 ? ' tomorrow' : ' next week'}`
                : `${what} is ${days === 0 ? 'today' : days === 1 ? 'tomorrow' : 'in a week'}`,
            body: describeYears(date.kind, date.year, on) ?? '',
            category: 'plain' as const,
            urgent: false,
          }))
          .filter((r) => r.at > now)
          .slice(0, 1);
      });
    })
    .sort((a, b) => a.at - b.at)
    .slice(0, MAX_DATE_REMINDERS);
}

/** Two weeks before a birthday, when there is still time to buy something. */
function planGifts(db: SyncDb, now: number): Reminder[] {
  if (!getReminderSettings(db).dates) return [];
  const today = dayKey(new Date(now));
  return getBirthdayGifts(db)
    .flatMap(({ contactId, name, count, month, day }) => {
      const first = nextOn({ month, day }, today);
      return [first, nextOn({ month, day }, addDays(first, 1))]
        .map((on): Reminder => ({
          id: `gift:${contactId}:${on}`,
          at: timeOn(addDays(on, -GIFT_DAYS), DUE_MINUTE),
          title: `${name}’s birthday is in two weeks`,
          body: count === 1 ? 'You have a gift idea' : `You have ${count} gift ideas`,
          category: 'plain',
          urgent: false,
        }))
        .filter((r) => r.at > now)
        .slice(0, 1);
    })
    .slice(0, MAX_DUE_REMINDERS);
}

/** Insurance, warranties and anything else that ends. */
function planDues(db: SyncDb, now: number): Reminder[] {
  const settings = getReminderSettings(db);
  if (!settings.dates) return [];
  const snoozed = getSnoozes(db);

  return getAllDues(db)
    .flatMap((due) =>
      DUE_NOTICES.filter(({ bit }) => due.notices & bit).map(({ days, when }): Reminder => {
        const id = `due:${due.id}:${due.endsOn}:${days}`;
        const knocks = days === 0 && due.knock;
        return {
          id,
          at: snoozed.get(id) ?? timeOn(addDays(due.endsOn, -days), DUE_MINUTE),
          title: `${due.name} ${willRenew(due.name) ? 'is due' : 'ends'} ${when}`,
          body: [due.thing, due.note].filter(Boolean).join(', '),
          category: 'plain',
          urgent: false,
          ...(knocks && { alarm: alarmFor('due', 'alarm', settings) }),
        };
      }),
    )
    .filter((r) => r.at > now - (r.alarm ? STILL_RINGING_MS : 0))
    .sort((a, b) => a.at - b.at)
    .slice(0, MAX_DUE_REMINDERS);
}

/** The person's own papers. They are locked, so the words don't say which one. */
function planPapers(db: SyncDb, now: number): Reminder[] {
  if (!getReminderSettings(db).dates) return [];
  return getEnding(db)
    .flatMap(({ id, endsOn }) =>
      DUE_NOTICES.filter(({ days }) => days === 30 || days === 0).map(
        ({ days, when }): Reminder => ({
          id: `paper:${id}:${endsOn}:${days}`,
          at: timeOn(addDays(endsOn, -days), DUE_MINUTE),
          title: `One of your papers ends ${when}`,
          body: 'It’s in your locked room',
          category: 'plain',
          urgent: false,
        }),
      ),
    )
    .filter((r) => r.at > now)
    .slice(0, MAX_DUE_REMINDERS);
}

/** Bills that change each time, so the budget can be right. */
function planBills(db: SyncDb, now: number): Reminder[] {
  if (!getReminderSettings(db).dates) return [];
  const today = dayKey(new Date(now));
  return getRegulars(db)
    .filter((r) => !r.fixed)
    .flatMap((r) => daysOf(r, today, addDays(today, BILL_DAYS)))
    .filter((d) => d.unknown)
    .map(({ regular, day }): Reminder => ({
      id: `bill:${regular.id}:${day}`,
      at: timeOn(day, DUE_MINUTE),
      title: `How much was ${regular.name}?`,
      body: 'Add it to keep your budget right',
      category: 'plain',
      urgent: false,
    }))
    .filter((r) => r.at > now)
    .slice(0, MAX_BILL_REMINDERS);
}

/** Each day while there is a budget, as it is only right when everything is written down. */
function planExpenses(db: SyncDb, now: number): Reminder[] {
  const { remind, remindAt, startDay } = getMoneySettings(db);
  if (!remind) return [];
  const today = dayKey(new Date(now));
  return Array.from({ length: EXPENSE_DAYS }, (_, i) => addDays(today, i))
    .filter((day) => getSetBudget(db, monthOf(day, startDay)) !== null)
    .map((day): Reminder => ({
      id: `expenses:${day}`,
      at: timeOn(day, remindAt),
      title: 'Did you spend anything today?',
      body: 'Write it down while you remember',
      category: 'plain',
      urgent: false,
    }))
    .filter((r) => r.at > now);
}

/** For the cook, on mornings with something planned that hasn't been sent yet. */
function planMeals(db: SyncDb, now: number): Reminder[] {
  const { remind, remindAt } = getSendSettings(db);
  if (!remind || !getCooks(db)) return [];
  const today = dayKey(new Date(now));
  const table = getTable(db, getDiet(db));
  return Array.from({ length: MEAL_DAYS }, (_, i) => addDays(today, i))
    .filter((day) => timeOn(day, remindAt) > now && !isSent(db, day))
    .filter((day) => getMenu(db, day, table).meals.length > 0)
    .map((day): Reminder => ({
      id: `meals:${day}`,
      at: timeOn(day, remindAt),
      title: 'Send today’s meals to your family',
      body: 'The picture is ready',
      category: 'plain',
      urgent: false,
    }));
}

/** Readings at the same time share one. What someone prays is private, so no names. */
function planReadings(db: SyncDb, now: number): Reminder[] {
  const settings = getReminderSettings(db);
  const snoozed = getSnoozes(db);
  const today = dayKey(new Date(now));
  // With today's counts. Once read, it isn't asked for again that day.
  const all = getReadings(db, today).filter((r) => r.remind !== 'no');
  return Array.from({ length: all.length > 0 ? READING_DAYS : 0 }, (_, i) => addDays(today, i))
    .flatMap((day) => {
      const waiting = all.filter((r) => day !== today || r.count === 0);
      return [...new Set(waiting.map((r) => r.minuteOfDay))].map((minute): Reminder => {
        const id = `reading:${day}:${minute}`;
        const these = waiting.filter((r) => r.minuteOfDay === minute);
        const knocks = these.some((r) => r.remind === 'knock');
        return {
          id,
          at: (knocks && snoozed.get(id)) || timeOn(day, minute),
          title: these.length === 1 ? 'Time for your reading' : 'Time for your readings',
          body: 'Your lamp is waiting',
          category: 'plain',
          urgent: false,
          ...(knocks && { alarm: alarmFor('due', 'alarm', settings) }),
        };
      });
    })
    .filter((r) => r.at > now - (r.alarm ? STILL_RINGING_MS : 0));
}

/** Festivals and poojas, on the date the person set. */
function planOccasions(db: SyncDb, now: number): Reminder[] {
  if (!getReminderSettings(db).dates) return [];
  return getOccasions(db)
    .flatMap((o) =>
      NOTICES.filter(({ bit }) => o.notices & bit).map(({ days }): Reminder => ({
        id: `occasion:${o.id}:${o.day}:${days}`,
        at: timeOn(addDays(o.day, -days), OCCASION_MINUTE),
        title: `${o.name} is ${days === 0 ? 'today' : days === 1 ? 'tomorrow' : 'in a week'}`,
        body: o.minuteOfDay === null ? '' : `At ${formatTime(o.minuteOfDay)}`,
        category: 'plain',
        urgent: false,
      })),
    )
    .filter((r) => r.at > now)
    .sort((a, b) => a.at - b.at)
    .slice(0, MAX_DATE_REMINDERS);
}

function planWater(db: SyncDb, now: number, canRing: boolean): Reminder[] {
  const settings = getWaterSettings(db);
  if (!settings.remind) return [];
  const all = getReminderSettings(db);
  const rings = canRing && settings.ring !== 'notify';
  const snoozed = getSnoozes(db);
  const drunk = db.select().from(waterGlasses).all();
  const today = dayKey(new Date(now));
  const reachedGoal = countGlasses(db, today) >= settings.goal;

  return Array.from({ length: WATER_DAYS }, (_, i) => addDays(today, i))
    .slice(reachedGoal ? 1 : 0)
    .flatMap((day) =>
      waterTimes(settings).map((minute): Reminder => {
        const id = `water:${day}:${minute}`;
        const at = (rings && snoozed.get(id)) || timeOn(day, minute);
        return {
          id,
          at,
          title: rings ? 'Time for a glass of water' : 'Time for some water',
          body: `Your goal is ${settings.goal} glasses a day`,
          category: 'water',
          urgent: false,
          ...(rings && { alarm: alarmFor('water', ringAt(at, settings.ring, all), all) }),
        };
      }),
    )
    .filter((r) => r.at > now - (rings ? STILL_RINGING_MS : 0))
    .filter((r) => !drunk.some((glass) => glass.id === r.id));
}

function planChores(db: SyncDb, now: number): Reminder[] {
  const settings = getReminderSettings(db);
  const snoozed = getSnoozes(db);
  const today = dayKey(new Date(now));

  const check = (chore: Chore, day: string) => ({
    ...alarmFor('check', chore.ring, settings),
    id: `check:${chore.id}:${day}`,
    title: 'Is it done?',
  });
  const start = (chore: Chore, id: string, day: string, usual: number): Reminder => {
    // Put off by hand, so it rings even in quiet hours.
    const put = snoozed.get(id);
    const at = put ?? usual;
    return {
      id,
      at,
      title: chore.name,
      body: `Takes about ${formatSpan(chore.minutes * minuteMs)}`,
      category: 'plain',
      urgent: chore.ring === 'alarm',
      alarm: {
        ...alarmFor('chore', put ? chore.ring : ringAt(at, chore.ring, settings), settings),
        check: { ...check(chore, day), minutes: chore.minutes, name: chore.name },
      },
    };
  };

  return getChores(db, now)
    .flatMap((chore): Reminder[] => {
      const { id, state, day, log, minuteOfDay } = chore;
      if (state === 'finished') return [];
      if (state === 'doing' && log?.startedAt && log.checkAt) {
        const { title, id: checkId, ...alarm } = check(chore, day);
        return [
          {
            id: checkId,
            at: log.checkAt,
            title,
            body: `${chore.name}, started at ${formatTime(minuteOf(log.startedAt)).replace(/ .m$/, '')}`,
            category: 'plain',
            urgent: true,
            alarm,
          },
        ];
      }

      const reminders: Reminder[] = [];
      let next: string | null = day;
      if (state !== 'later') {
        // This one is waiting. It comes back each day until it is done or due again.
        const until = nextAfter(chore, today);
        for (let i = 0; i <= CHORE_RETRIES; i++) {
          const on = addDays(today, i);
          if (until && on >= until) break;
          if (on < day) continue;
          const key = on === day ? `chore:${id}:${day}` : `chore:${id}:${day}@${on}`;
          reminders.push(start(chore, key, day, timeOn(on, minuteOfDay)));
        }
        next = until;
      }
      const last = addDays(today, CHORE_DAYS);
      for (; next && next <= last; next = nextAfter(chore, next)) {
        reminders.push(start(chore, `chore:${id}:${next}`, next, timeOn(next, minuteOfDay)));
      }
      return reminders;
    })
    .filter((r) => r.at > now - STILL_RINGING_MS)
    .sort((a, b) => a.at - b.at)
    .slice(0, MAX_CHORE_REMINDERS);
}

function planAll(db: SyncDb, now: number, canRing: boolean): Reminder[] {
  return [
    ...planDoses(db, now, canRing),
    ...planRefills(db, now),
    ...planDates(db, now),
    ...planGifts(db, now),
    ...planDues(db, now),
    ...planPapers(db, now),
    ...planBills(db, now),
    ...planExpenses(db, now),
    ...planMeals(db, now),
    ...planReadings(db, now),
    ...planOccasions(db, now),
    ...planWater(db, now, canRing),
    ...planChores(db, now),
  ];
}

/** Every reminder the phone should have waiting, as of now. */
export const planReminders = (db: SyncDb, now: number, canRing = true): Reminder[] =>
  planAll(db, now, canRing).filter((r) => r.at > now);

/** Alarms that have just rung and that nobody has answered. */
export const waitingAlarms = (db: SyncDb, now: number): string[] =>
  planAll(db, now, true)
    .filter((r) => r.alarm && r.at <= now)
    .map((r) => r.id);
