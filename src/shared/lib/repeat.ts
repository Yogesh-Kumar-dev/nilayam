import { addDays, daysBetween, sameDayMonths } from './dates';

export type RepeatUnit = 'once' | 'day' | 'week' | 'month';
/** Something that comes round every so many days, weeks or months, or only once. */
export type Repeat = { startsOn: string; unit: RepeatUnit; every: number };

/** Its day after so many repeats. The first is 0. */
function nthDay({ startsOn, unit, every }: Repeat, n: number): string {
  if (unit === 'month') return sameDayMonths(startsOn, n * every);
  return addDays(startsOn, unit === 'once' ? 0 : n * every * (unit === 'week' ? 7 : 1));
}

/** How many times it has come round by `day`, counting from 0. */
function repeatsBy(chore: Repeat, day: string): number {
  if (chore.unit === 'once') return 0;
  const longest = { day: 1, week: 7, month: 31 }[chore.unit] * chore.every;
  // Months can be shorter than this, so it may start low but never high.
  let n = Math.floor(daysBetween(chore.startsOn, day) / longest);
  while (nthDay(chore, n + 1) <= day) n++;
  return n;
}

/** Its latest day up to and including `day`, or null if it hasn't started. */
export const latestOn = (chore: Repeat, day: string): string | null =>
  day < chore.startsOn ? null : nthDay(chore, repeatsBy(chore, day));

/** Its first day after `day`, or null if there is none. */
export function nextAfter(chore: Repeat, day: string): string | null {
  if (day < chore.startsOn) return chore.startsOn;
  return chore.unit === 'once' ? null : nthDay(chore, repeatsBy(chore, day) + 1);
}

const units: Record<Exclude<RepeatUnit, 'once'>, string> = { day: 'day', week: 'week', month: 'month' };

/** "once", "every day" or "every 2 weeks" */
export function describeRepeat({ unit, every }: Pick<Repeat, 'unit' | 'every'>): string {
  if (unit === 'once') return 'once';
  return every === 1 ? `every ${units[unit]}` : `every ${every} ${units[unit]}s`;
}
