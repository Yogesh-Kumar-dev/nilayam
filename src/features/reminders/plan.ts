import { gte } from 'drizzle-orm';

import { doseLogs } from '@/features/health/schema';
import { foodLabels } from '@/features/health/labels';
import { dosesOn, getMedicines, isFinished, type Dose } from '@/features/health/medicines';
import type { SyncDb } from '@/shared/db/types';
import { addDays, dayKey, formatTime, timeOn } from '@/shared/lib/dates';
import type { Reminder } from '@/shared/notifications/types';

import { NOTICES } from './constants';
import { describeYears, getSpecialDates, nextOn } from './dates';
import { getReminderSettings, getWaterSettings } from './settings';
import { countGlasses, waterTimes } from './water';

// Android keeps at most 500 alarms for an app, so each kind has a share. The plan
// is renewed whenever the app opens or a notification button is used.
const DOSE_DAYS = 60;
const MAX_DOSE_REMINDERS = 300;
const WATER_DAYS = 7;
const MAX_DATE_REMINDERS = 100;

const minuteMs = 60_000;

const doseText = (d: Dose) =>
  `${d.name}, ${d.dose}${d.food === 'any' ? '' : ` ${foodLabels[d.food].toLowerCase()}`}`;

/** Doses still waiting at one time of one day. They share a notification. */
export const waitingAt = (doses: readonly Dose[], minuteOfDay: number) =>
  doses.filter((d) => d.outcome === null && d.minuteOfDay === minuteOfDay);

function planDoses(db: SyncDb, now: number): Reminder[] {
  const { medicines: on, again, showNames } = getReminderSettings(db);
  if (!on) return [];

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
      const at = timeOn(day, minute);

      if (at > now) {
        reminders.push({
          id: `dose:${day}:${minute}`,
          at,
          title: one ? 'Time for your medicine' : 'Time for your medicines',
          body: showNames ? names : `${waiting.length} to take now`,
          category: 'dose',
          urgent: true,
        });
      }
      if (again > 0 && at + again * minuteMs > now) {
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

function planDates(db: SyncDb, now: number): Reminder[] {
  if (!getReminderSettings(db).dates) return [];
  const today = dayKey(new Date(now));

  return getSpecialDates(db)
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
            title: `${what} is ${days === 0 ? 'today' : days === 1 ? 'tomorrow' : 'in a week'}`,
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

function planWater(db: SyncDb, now: number): Reminder[] {
  const settings = getWaterSettings(db);
  if (!settings.remind) return [];
  const today = dayKey(new Date(now));
  const reachedGoal = countGlasses(db, today) >= settings.goal;

  return Array.from({ length: WATER_DAYS }, (_, i) => addDays(today, i))
    .slice(reachedGoal ? 1 : 0)
    .flatMap((day) =>
      waterTimes(settings).map((minute) => ({
        id: `water:${day}:${minute}`,
        at: timeOn(day, minute),
        title: 'Time for some water',
        body: `Your goal is ${settings.goal} glasses a day`,
        category: 'water' as const,
        urgent: false,
      })),
    )
    .filter((r) => r.at > now);
}

/** Every reminder the phone should have waiting, as of now. */
export const planReminders = (db: SyncDb, now: number): Reminder[] => [
  ...planDoses(db, now),
  ...planDates(db, now),
  ...planWater(db, now),
];
