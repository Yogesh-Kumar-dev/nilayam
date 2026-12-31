import { formatDay } from './dates';

/** A day that comes round every year, with the year it began if that is known. */
export type YearlyDay = { month: number; day: number; year: number | null };

const SIZES = [2, 2, 4];

/** Puts the slashes in as someone types: "15081972" becomes "15/08/1972". */
export function withSlashes(text: string): string {
  const parts = [''];
  for (const [i, char] of [...text].entries()) {
    const last = parts.length - 1;
    if (/\d/.test(char)) {
      if (parts[last].length < SIZES[last]) parts[last] += char;
      else if (last < 2) parts.push(char);
    } else if (parts[last] !== '' && last < 2) {
      // "1/" is the first. In the middle of the text it may be a number being corrected.
      if (i === text.length - 1) parts[last] = parts[last].padStart(2, '0');
      parts.push('');
    }
  }
  return parts.join('/');
}

/** Reads "15/08/1972" or "15/08". Null when it isn't a day, or isn't finished. */
export function readDay(text: string, firstYear: number, lastYear: number): YearlyDay | null {
  const found = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4})?)?$/.exec(text);
  if (!found) return null;
  const [day, month] = [Number(found[1]), Number(found[2])];
  const year = found[3] ? Number(found[3]) : null;
  if (year !== null && (year < firstYear || year > lastYear)) return null;
  // Without a year, 29 February is a day like any other.
  const date = new Date(year ?? 2024, month - 1, day, 12);
  return date.getMonth() === month - 1 && date.getDate() === day ? { month, day, year } : null;
}

const two = (n: number) => String(n).padStart(2, '0');

/** The other way round, for changing one that is saved. */
export const typeDay = ({ month, day, year }: YearlyDay) =>
  [two(day), two(month), ...(year === null ? [] : [year])].join('/');

/** "15 August 1972", so a mixed-up day and month is easy to see. */
export const sayDay = ({ month, day, year }: YearlyDay) =>
  `${formatDay(`2024-${two(month)}-${two(day)}`)}${year === null ? '' : ` ${year}`}`;
