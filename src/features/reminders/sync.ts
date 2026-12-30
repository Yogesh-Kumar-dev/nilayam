import type { SyncDb } from '@/shared/db/types';
import { dayKey, minutesNow } from '@/shared/lib/dates';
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

import { planReminders, waitingAt } from './plan';
import { drinkGlass } from './water';

const SNOOZE_MS = 10 * 60_000;

/** `dose`, `late` and `snooze` ids hold the day and time of the doses. */
function parseDoseId(id: string) {
  const match = /^(?:dose|late|snooze):(\d{4}-\d{2}-\d{2}):(\d+)$/.exec(id);
  return match ? { day: match[1], minute: Number(match[2]) } : null;
}

const waitingFor = (db: SyncDb, day: string, minute: number) =>
  waitingAt(getDoses(db, day), minute);

async function syncOnce(db: SyncDb) {
  await setUpNotifications();
  const status = await getStatus();
  if (!status.allowed) return;

  const wanted = new Map(planReminders(db, Date.now()).map((r) => [r.id, r]));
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
  const run = queue.then(() => syncOnce(db));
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
