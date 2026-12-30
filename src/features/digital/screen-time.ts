import { addDays, timeOn } from '@/shared/lib/dates';
import type { PhoneApp, Spent } from '@/shared/usage/types';

export const DAYS_SHOWN = 7;

export type AppTime = PhoneApp & { ms: number };
export type DayTime = { day: string; total: number; apps: AppTime[] };

/**
 * The edges to ask the phone about: each midnight of the last week, and this time
 * yesterday, so today can be compared fairly before it is over.
 */
export function edgesFor(today: string, now: number): number[] {
  const midnights = Array.from({ length: DAYS_SHOWN + 1 }, (_, i) =>
    timeOn(addDays(today, i - DAYS_SHOWN + 1), 0),
  );
  const todayStarts = midnights[DAYS_SHOWN - 1];
  const yesterdayStarts = midnights[DAYS_SHOWN - 2];
  const sameTime = Math.min(todayStarts, yesterdayStarts + Math.max(0, now - todayStarts));
  return [...midnights.slice(0, -2), sameTime, ...midnights.slice(-2)];
}

const sumOf = (apps: AppTime[]) => apps.reduce((sum, a) => sum + a.ms, 0);

/** Named apps only, so the phone's own helpers don't count. Longest first. */
function named(spent: Spent, names: Map<string, string>): AppTime[] {
  return Object.entries(spent)
    .flatMap(([app, ms]) => (names.has(app) ? [{ app, name: names.get(app)!, ms }] : []))
    .sort((a, b) => b.ms - a.ms);
}

const merge = (a: Spent, b: Spent): Spent => {
  const all = { ...a };
  for (const [app, ms] of Object.entries(b)) all[app] = (all[app] ?? 0) + ms;
  return all;
};

/** Turns what the phone answered for `edgesFor` into days, oldest first. */
export function toDays(
  today: string,
  spans: Spent[],
  apps: PhoneApp[],
): { days: DayTime[]; byNowYesterday: number } {
  const names = new Map(apps.map((a) => [a.app, a.name]));
  const cut = DAYS_SHOWN - 2;
  const before = spans[cut] ?? {};
  const whole = [...spans.slice(0, cut), merge(before, spans[cut + 1] ?? {}), spans[cut + 2] ?? {}];
  return {
    days: Array.from({ length: DAYS_SHOWN }, (_, i) => {
      const list = named(whole[i] ?? {}, names);
      return { day: addDays(today, i - DAYS_SHOWN + 1), total: sumOf(list), apps: list };
    }),
    byNowYesterday: sumOf(named(before, names)),
  };
}

/** "2 hr 14 min", "45 min" or "Under 1 min" */
export function formatSpan(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return ms > 0 ? 'Under 1 min' : '0 min';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours > 0 && `${hours} hr`, rest > 0 && `${rest} min`].filter(Boolean).join(' ');
}

/** "54 min less than this time yesterday". Null when there is nothing to compare. */
export function compare(now: number, before: number): string | null {
  if (before === 0) return null;
  const gap = Math.round((now - before) / 60_000);
  if (gap === 0) return 'about the same as this time yesterday';
  return `${formatSpan(Math.abs(gap) * 60_000)} ${gap < 0 ? 'less' : 'more'} than this time yesterday`;
}
