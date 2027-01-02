import type { SyncDb } from '@/shared/db/types';
import * as alarms from '@/shared/alarms/device';
import type { Alarm, Answer } from '@/shared/alarms/types';
import { dayKey, minuteOf, minutesNow } from '@/shared/lib/dates';
import {
  cancel,
  dismiss,
  getScheduled,
  getStatus,
  schedule,
  setUpNotifications,
} from '@/shared/notifications/device';
import { signatureOf, type Reminder, type Response } from '@/shared/notifications/types';
import { getDoses, markDose } from '@/features/health/medicines';
import { quietStocks } from '@/features/health/stock';
import { drinkGlass } from '@/features/health/water';
import { syncWidget } from '@/features/hall/home-screen';
import { finishChore, giveMoreTime, startChore } from '@/features/household/chores';

import { planReminders, waitingAlarms, waitingAt } from './plan';
import { acknowledge, snooze } from './snoozes';

const SNOOZE_MS = 10 * 60_000;

/** `dose`, `late` and `snooze` ids hold the day and time of the doses. */
function parseDoseId(id: string) {
  const match = /^(?:dose|late|snooze):(\d{4}-\d{2}-\d{2}):(\d+)$/.exec(id);
  return match ? { day: match[1], minute: Number(match[2]) } : null;
}

const waitingFor = (db: SyncDb, day: string, minute: number) =>
  waitingAt(getDoses(db, day), minute);

/**
 * Writes down an answer given on an alarm, at the time it was given. The same one can
 * come twice, so doing it again must change nothing.
 */
export function applyAnswer(db: SyncDb, { id, action, at }: Answer) {
  const later = action === 'snooze' ? at + SNOOZE_MS : null;
  const more = /^more(\d+)$/.exec(action);

  const chore = /^(?:chore|check):(\d+):(\d{4}-\d{2}-\d{2})/.exec(id);
  if (chore) {
    const [choreId, day] = [Number(chore[1]), chore[2]];
    if (later) snooze(db, id, later);
    else if (more) giveMoreTime(db, choreId, day, at + Number(more[1]) * 60_000);
    else if (action === 'start') startChore(db, choreId, day, at);
    else if (action === 'done') finishChore(db, choreId, day, 'done', at);
    else if (action === 'skip') finishChore(db, choreId, day, 'skipped', at);
    return;
  }

  if (id.startsWith('due:') || id.startsWith('reading:')) {
    if (later) snooze(db, id, later);
    else acknowledge(db, id);
    return;
  }

  if (id.startsWith('water:')) {
    if (later) snooze(db, id, later);
    else if (action === 'drank') drinkGlass(db, dayKey(new Date(at)), at, id);
    return;
  }

  const dose = parseDoseId(id);
  if (!dose) return;
  if (later) snooze(db, id, later);
  else if (action === 'taken' || action === 'skip') {
    waitingFor(db, dose.day, dose.minute).forEach((d) =>
      markDose(db, dose.day, d, minuteOf(at), action === 'taken' ? 'taken' : 'skipped'),
    );
  }
}

/** Writes down new answers, then gives the phone a plan that includes them. */
async function syncAlarms(db: SyncDb, allowed: boolean) {
  for (let tries = 0; tries < 5; tries++) {
    const { seen, answers } = await alarms.getAnswers();
    answers.forEach((answer) => applyAnswer(db, answer));
    await alarms.clearAnswers(seen);

    const now = Date.now();
    // Without permission there would be a sound and nothing on screen to stop it.
    const plan = allowed
      ? planReminders(db, now).flatMap(({ id, at, title, body, alarm }): Alarm[] =>
          alarm ? [{ ...alarm, id, at, title, body }] : [],
        )
      : [];
    if (await alarms.setAlarms(plan, allowed ? waitingAlarms(db, now) : [], seen)) return;
  }
}

async function syncOnce(db: SyncDb) {
  await setUpNotifications();
  const status = await getStatus();
  if (alarms.isSupported) await syncAlarms(db, status.allowed);
  if (!status.allowed) return;

  const wanted = new Map(
    planReminders(db, Date.now(), alarms.isSupported)
      .filter((r) => !(r.alarm && alarms.isSupported))
      .map((r) => [r.id, r]),
  );
  for (const { id, signature } of await getScheduled()) {
    const reminder = wanted.get(id);
    if (reminder && signatureOf(reminder, status) === signature) {
      wanted.delete(id);
      continue;
    }
    // A snoozed dose isn't in the plan. Keep it while it is still waiting.
    const snoozed = id.startsWith('snooze:') ? parseDoseId(id) : null;
    if (snoozed && waitingFor(db, snoozed.day, snoozed.minute).length > 0) continue;
    if (!reminder) await cancel(id);
  }
  for (const reminder of wanted.values()) {
    await schedule(reminder, signatureOf(reminder, status));
  }
}

let queue: Promise<void> = Promise.resolve();

/** Makes the phone's waiting notifications match the plan. One run at a time. */
export function syncReminders(db: SyncDb): Promise<void> {
  const run = queue.then(async () => {
    await syncOnce(db);
    // After the answers are written down, so it counts them.
    await syncWidget(db).catch((error: unknown) => console.warn('The widget is behind', error));
  });
  queue = run.catch((error: unknown) => console.warn('Reminders were not updated', error));
  return run;
}

/**
 * Does what a notification button says. Android can deliver the same tap twice,
 * so doing it again must change nothing.
 */
export async function handleResponse(db: SyncDb, { id, action }: Response) {
  if (action === 'open') return;

  if (action === 'drank') {
    drinkGlass(db, dayKey(new Date()), Date.now(), id);
    await dismiss(id);
    return syncReminders(db);
  }

  const refill = /^refill:(\d{4}-\d{2}-\d{2})$/.exec(id);
  if (refill) {
    if (action === 'later') quietStocks(db, refill[1]);
    await dismiss(id);
    return syncReminders(db);
  }

  const about = parseDoseId(id);
  if (!about) return;
  const { day, minute } = about;
  const waiting = waitingFor(db, day, minute);
  if (action === 'snooze') {
    if (waiting.length > 0) {
      const one = waiting.length === 1;
      const reminder: Reminder = {
        id: `snooze:${day}:${minute}`,
        at: Date.now() + SNOOZE_MS,
        title: one ? 'Time for your medicine' : 'Time for your medicines',
        body: `${waiting.length} still to take`,
        category: 'dose',
        urgent: true,
      };
      await schedule(reminder, signatureOf(reminder, await getStatus()));
    }
  } else {
    const outcome = action === 'skip' ? 'skipped' : 'taken';
    waiting.forEach((dose) => markDose(db, day, dose, minutesNow(), outcome));
  }
  for (const kind of ['dose', 'late', 'snooze']) await dismiss(`${kind}:${day}:${minute}`);
  return syncReminders(db);
}
