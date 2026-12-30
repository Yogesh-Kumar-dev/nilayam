import {
  addDays,
  countDays,
  daysBetween,
  formatDay,
  formatDayFrom,
  formatTime,
  hasDay,
  WEEKDAYS,
} from '@/shared/lib/dates';

import type { FoodTiming, IssueKind } from './constants';
import type { Issue } from './issues';
import type { Medicine } from './medicines';

export const kindLabels: Record<IssueKind, string> = { long: 'Long term', short: 'Short term' };

export const foodLabels: Record<FoodTiming, string> = {
  any: 'Any time',
  before: 'Before food',
  after: 'After food',
};

const list = (items: string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

/** "8:30 am and 8:30 pm" */
export const listTimes = (times: number[]) => list(times.map(formatTime));

/** "Since 12 March 2024", "Started 28 December, day 3" or "3 to 6 August" */
export function describeIssue(issue: Issue, today: string): string {
  const { startedOn, endedOn, kind } = issue;
  if (endedOn) {
    const end = formatDayFrom(endedOn, today);
    return startedOn && startedOn !== endedOn ? `${formatDayFrom(startedOn, today)} to ${end}` : `Until ${end}`;
  }
  if (!startedOn) return 'Start date not known';
  const start = formatDayFrom(startedOn, today);
  if (kind === 'long') return `Since ${start}`;
  return `Started ${start}, day ${daysBetween(startedOn, today) + 1}`;
}

/** "1 tablet after food, 8:30 am and 8:30 pm" with its days if not every day. */
export function describeMedicine(m: Medicine): string {
  const food = m.food === 'any' ? '' : ` ${foodLabels[m.food].toLowerCase()}`;
  const days =
    countDays(m.daysMask) === 7
      ? ''
      : ` on ${list(WEEKDAYS.filter((_, i) => hasDay(m.daysMask, i)).map((d) => d.slice(0, 3)))}`;
  return `${m.dose}${food}, ${listTimes(m.times)}${days}`;
}

/** What is left of a course: "2 days left", "Last day" or "Starts 4 January". */
export function describeCourse(m: Medicine, today: string): string | null {
  if (m.startsOn > today) return `Starts ${formatDay(m.startsOn)}`;
  if (!m.endsOn) return null;
  const left = daysBetween(today, m.endsOn) + 1;
  if (left < 1) return `Ended ${formatDayFrom(m.endsOn, today)}`;
  return left === 1 ? 'Last day' : `${left} days left`;
}

/** The last day of a course that lasts this many days. */
export const lastDay = (startsOn: string, days: number) => addDays(startsOn, days - 1);
