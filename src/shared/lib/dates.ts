/** Local calendar days as YYYY-MM-DD. Weekdays count from Monday = 0. */

export const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const toKey = (d: Date) =>
  [
    String(d.getFullYear()).padStart(4, '0'),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');

/** Noon, so a clock change can never move it to another day. */
function toDate(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

export const dayKey = (date: Date) => toKey(date);

export function addDays(key: string, days: number): string {
  const date = toDate(key);
  date.setDate(date.getDate() + days);
  return toKey(date);
}

export const weekdayOf = (key: string) => (toDate(key).getDay() + 6) % 7;
export const mondayOf = (key: string) => addDays(key, -weekdayOf(key));
export const dayOfMonth = (key: string) => toDate(key).getDate();

export const isMonday = (key: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(key) && addDays(key, 0) === key && weekdayOf(key) === 0;

/** "4 January" */
export function formatDay(key: string): string {
  const date = toDate(key);
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

/** "4 to 10 January" or "28 December to 3 January" */
export function formatWeek(monday: string): string {
  const sunday = addDays(monday, 6);
  const sameMonth = monday.slice(0, 7) === sunday.slice(0, 7);
  return `${sameMonth ? dayOfMonth(monday) : formatDay(monday)} to ${formatDay(sunday)}`;
}

/** "8:00 am" from minutes after midnight. */
export function formatTime(minuteOfDay: number): string {
  const hour = Math.floor(minuteOfDay / 60);
  const minute = String(minuteOfDay % 60).padStart(2, '0');
  return `${hour % 12 || 12}:${minute} ${hour < 12 ? 'am' : 'pm'}`;
}
