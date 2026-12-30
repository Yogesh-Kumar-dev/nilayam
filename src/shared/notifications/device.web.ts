import type { Reminder, Response, Scheduled, Status } from './types';

// The browser is only for development. This keeps reminders in memory, where
// `nilayamReminders` in the console shows them.
const scheduled = new Map<string, Reminder & { signature: string }>();
let allowed = false;
(globalThis as { nilayamReminders?: typeof scheduled }).nilayamReminders = scheduled;

export const setUpNotifications = async () => {};
export const getStatus = async (): Promise<Status> => ({ allowed, canAsk: true, exact: false });
export const askToNotify = async () => (allowed = true);
export const askForExactTimes = async () => {};
export const getScheduled = async (): Promise<Scheduled[]> =>
  [...scheduled.values()].map((r) => ({ id: r.id, signature: r.signature }));
export const schedule = async (reminder: Reminder, signature: string) => {
  scheduled.set(reminder.id, { ...reminder, signature });
};
export const cancel = async (id: string) => {
  scheduled.delete(id);
};
export const dismiss = async (_id: string) => {};
export const onResponse = (_handle: (response: Response) => void) => () => {};
