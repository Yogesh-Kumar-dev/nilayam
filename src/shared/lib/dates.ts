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

export const MONTHS = [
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

/** Whole days from one day to another. */
export const daysBetween = (from: string, to: string) =>
  Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);

/** "12 March", or "12 March 2024" in another year than `today`. */
export const formatDayFrom = (key: string, today: string) =>
  key.slice(0, 4) === today.slice(0, 4) ? formatDay(key) : `${formatDay(key)} ${key.slice(0, 4)}`;

/** Minutes after midnight of a moment in milliseconds. */
export const minuteOf = (time: number) => {
  const date = new Date(time);
  return date.getHours() * 60 + date.getMinutes();
};
export const minutesNow = () => minuteOf(Date.now());

/** The first of a month, moved by a number of months. */
export function addMonths(key: string, months: number): string {
  const date = toDate(key);
  return toKey(new Date(date.getFullYear(), date.getMonth() + months, 1, 12));
}

/** "March 2024" */
export function formatMonth(key: string): string {
  const date = toDate(key);
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

// A set of weekdays is stored as one bit per day, Monday = 1 up to Sunday = 64.
export const EVERY_DAY = 127;
export const hasDay = (mask: number, weekday: number) => (mask & (1 << weekday)) !== 0;
export const toggleDay = (mask: number, weekday: number) => mask ^ (1 << weekday);
export const countDays = (mask: number) =>
  WEEKDAYS.filter((_, weekday) => hasDay(mask, weekday)).length;

/** A local time on a day, in milliseconds. Right across clock changes too. */
export function timeOn(day: string, minuteOfDay: number): number {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date, 0, minuteOfDay).getTime();
}

/** "Every day", "Monday to Friday", "Weekends", or "Mon, Wed, Fri". */
export function formatDays(mask: number): string {
  if (mask === EVERY_DAY) return 'Every day';
  if (mask === 31) return 'Monday to Friday';
  if (mask === 96) return 'Weekends';
  return WEEKDAYS.filter((_, weekday) => hasDay(mask, weekday))
    .map((name) => name.slice(0, 3))
    .join(', ');
}

/** "2 hr 14 min", "45 min" or "Under 1 min" */
export function formatSpan(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return ms > 0 ? 'Under 1 min' : '0 min';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours > 0 && `${hours} hr`, rest > 0 && `${rest} min`].filter(Boolean).join(' ');
}

/** The same day of the month, some months on. The 31st becomes the last day where there isn't one. */
export function sameDayMonths(key: string, months: number): string {
  const first = addMonths(key, months);
  const last = dayOfMonth(addDays(addMonths(first, 1), -1));
  return addDays(first, Math.min(dayOfMonth(key), last) - 1);
}
