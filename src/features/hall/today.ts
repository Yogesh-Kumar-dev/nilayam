import { getOccasions } from '@/features/devotion/occasions';
import { countGlasses } from '@/features/health/water';
import { getDoses } from '@/features/health/medicines';
import { getStocks } from '@/features/health/stock';
import { getChores, type ChoreNow } from '@/features/household/chores';
import { describeYears, getUpcoming } from '@/features/household/dates';
import { getAllDues, whenDue, willRenew } from '@/features/household/things';
import { isTimeToSend } from '@/features/meals/plan/menu';
import { getWeek, type PlannedPlace } from '@/features/meals/plan/plans';
import { getNotes, getTable, type Table } from '@/features/meals/table';
import { daysOf, getRegulars } from '@/features/money/regulars';
import { getEnding } from '@/features/papers/papers';
import { getWaterSettings } from '@/features/reminders/settings';
import { getShoppingNow, type ShoppingNow } from '@/features/shopping/notes';
import type { SyncDb } from '@/shared/db/types';
import {
  addDays,
  dayKey,
  daysBetween,
  formatTime,
  minuteOf,
  mondayOf,
  timeOn,
  weekdayOf,
} from '@/shared/lib/dates';
import { getCooks } from '@/shared/profile/cook';
import { getDiet } from '@/shared/profile/diet';
import type { RoomName } from '@/shared/theme/colors';
import type { IconName } from '@/shared/ui/icon';

/** A meal is still the next one for this long after its time. */
export const STILL_EATING = 60;
const SOON = 7;
/** Something nobody renewed stops being news after this. */
const LATE = 30;
const PAPER_SOON = 14;
const BILL_SOON = 3;
/** How far back a bill can still be asked about. */
const BILL_ASKED = 14;

export type NextMeal = {
  week: string;
  place: PlannedPlace;
  tomorrow: boolean;
  allergies: string[];
};
export type Medicines = {
  count: number;
  minute: number;
  /** Its time has come. */
  now: boolean;
};
export type Soon = {
  key: string;
  room: RoomName;
  icon: IconName;
  title: string;
  line: string;
  /** Days from today. Below zero is late. */
  days: number;
  href:
    | { pathname: '/special-date' | '/thing' | '/occasion' | '/regular'; params: { id: string } }
    | { pathname: '/bill'; params: { regular: string; day: string } }
    | { pathname: '/digital' }
    | { pathname: '/health'; params: { tab: 'medicines'; from: string } };
};
export type Hall = {
  /** `none` while no week is planned. Null for someone who doesn't cook, and when there is nothing left to eat until tomorrow night. */
  meal: NextMeal | 'none' | null;
  /** Today's meals are planned, and the family hasn't been told yet. */
  send: boolean;
  medicines: Medicines | null;
  chores: ChoreNow[];
  water: boolean;
  /** Notes and bags, never what is on them. */
  shopping: ShoppingNow[];
  soon: Soon[];
};

export function nextMeal(
  db: SyncDb,
  today: string,
  minute: number,
  table: Table = getTable(db, getDiet(db)),
): Hall['meal'] {
  const diet = getDiet(db);
  for (const day of [today, addDays(today, 1)]) {
    const week = mondayOf(day);
    const { plan, places } = getWeek(db, week, diet, table);
    if (!plan) {
      if (day === today) return 'none';
      continue;
    }
    const place = places
      .filter((p) => p.weekday === weekdayOf(day))
      .sort((a, b) => a.slot.minuteOfDay - b.slot.minuteOfDay)
      .find(
        (p) =>
          (day !== today || p.slot.minuteOfDay + STILL_EATING > minute) &&
          // A snack nobody chose isn't missed. A main meal is.
          (p.meal || p.off || (p.mealType !== 'snack' && table.cards[p.mealType].length > 0)),
      );
    if (place) {
      const allergies = place.meal ? getNotes(table, place.meal, place.mealType).allergies : [];
      return { week, place, tomorrow: day !== today, allergies };
    }
  }
  return null;
}

/** The ones whose time has come, or else the next ones today. Never their names. */
function nextMedicines(db: SyncDb, today: string, now: number): Medicines | null {
  const waiting = getDoses(db, today).filter(
    // A time that had already passed when the medicine was added isn't waiting.
    (d) => d.outcome === null && d.addedAt * 1000 <= timeOn(today, d.minuteOfDay),
  );
  const minute = minuteOf(now);
  const due = waiting.filter((d) => d.minuteOfDay <= minute);
  if (due.length > 0) {
    return { count: due.length, minute: Math.min(...due.map((d) => d.minuteOfDay)), now: true };
  }
  if (waiting.length === 0) return null;
  const first = Math.min(...waiting.map((d) => d.minuteOfDay));
  const count = waiting.filter((d) => d.minuteOfDay === first).length;
  return { count, minute: first, now: false };
}

const DATE_WORDS = {
  birthday: 'Birthday',
  anniversary: 'Anniversary',
  other: '',
  remembrance: 'Remembered',
} as const;

/** One line for all of them, because a medicine is never named here. */
function refills(db: SyncDb, today: string, now: number): Soon[] {
  const low = getStocks(db, today).filter((s) => s.state === 'low');
  if (low.length === 0) return [];
  return [
    {
      key: 'refill',
      room: 'health',
      icon: 'health',
      title: 'Buy more medicine',
      line: low.length === 1 ? 'One is about to run out' : `${low.length} are about to run out`,
      days: Math.min(...low.map((s) => (s.lastDay ? daysBetween(today, s.lastDay) : 0))),
      href: { pathname: '/health', params: { tab: 'medicines', from: `hall:${now}` } },
    },
  ];
}

function comingUp(db: SyncDb, today: string, now: number): Soon[] {
  const away = (day: string) => daysBetween(today, day);
  const id = (n: number) => ({ id: String(n) });
  const dates = getUpcoming(db, today)
    .filter((d) => d.daysAway <= SOON)
    .map((d): Soon => ({
      key: `date:${d.id}`,
      room: 'people',
      icon: d.kind === 'birthday' ? 'gift' : 'heart',
      title: d.name,
      line: [DATE_WORDS[d.kind], describeYears(d.kind, d.year, d.on)?.toLowerCase()]
        .filter(Boolean)
        .join(', '),
      days: d.daysAway,
      href: { pathname: '/special-date', params: id(d.id) },
    }));
  const dues = getAllDues(db)
    .filter((d) => away(d.endsOn) <= SOON && away(d.endsOn) >= (willRenew(d.name) ? -LATE : 0))
    .map((d): Soon => ({
      key: `due:${d.id}`,
      room: 'household',
      icon: 'house',
      title: d.name,
      line: willRenew(d.name) ? d.thing : `${d.thing}, ends`,
      days: away(d.endsOn),
      href: { pathname: '/thing', params: id(d.thingId) },
    }));
  // They are locked, so the words don't say which one.
  const papers = getEnding(db)
    .filter((p) => away(p.endsOn) <= PAPER_SOON && away(p.endsOn) >= 0)
    .map((p): Soon => ({
      key: `paper:${p.id}`,
      room: 'digital',
      icon: 'document',
      title: 'One of your papers ends',
      line: 'It’s in your locked room',
      days: away(p.endsOn),
      href: { pathname: '/digital' },
    }));
  const occasions = getOccasions(db)
    .filter((o) => away(o.day) >= 0 && away(o.day) <= SOON)
    .map((o): Soon => ({
      key: `occasion:${o.id}`,
      room: 'devotion',
      icon: 'bell',
      title: o.name,
      line: o.minuteOfDay === null ? '' : `At ${formatTime(o.minuteOfDay)}`,
      days: away(o.day),
      href: { pathname: '/occasion', params: id(o.id) },
    }));
  const bills = getRegulars(db).flatMap((r) => {
    // Milk every morning isn't news. A bill once a month is.
    if (r.unit !== 'month') return [];
    return daysOf(r, addDays(today, -BILL_ASKED), addDays(today, BILL_SOON)).flatMap(
      (d): Soon[] => {
        const days = away(d.day);
        if (d.skipped) return [];
        const base = { room: 'money' as const, icon: 'rupee' as const, days: Math.max(0, days) };
        if (d.unknown && days <= 0) {
          return [
            {
              ...base,
              key: `bill:${r.id}:${d.day}`,
              title: `How much was ${r.name}?`,
              line: 'Add it to keep your budget right',
              href: { pathname: '/bill', params: { regular: String(r.id), day: d.day } },
            },
          ];
        }
        return days < 0
          ? []
          : [
              {
                ...base,
                key: `bill:${r.id}:${d.day}`,
                title: r.name,
                line: 'Regular payment',
                href: { pathname: '/regular', params: id(r.id) },
              },
            ];
      },
    );
  });
  return [
    ...refills(db, today, now),
    ...dates,
    ...dues,
    ...papers,
    ...occasions,
    ...bills,
  ].sort((a, b) => a.days - b.days);
}

/** "Today", "Tomorrow", "In 3 days" or "2 days late" */
export function describeAway(days: number, today: string): string {
  const words = whenDue({ name: 'Insurance', endsOn: addDays(today, days) }, today);
  return words[0].toUpperCase() + words.slice(1);
}

/**
 * What needs someone today, from every room. Only what is there: nothing is counted,
 * scored or suggested.
 */
export function getHall(db: SyncDb, now: number): Hall {
  const today = dayKey(new Date(now));
  const cooks = getCooks(db);
  const table = getTable(db, getDiet(db));
  return {
    meal: cooks ? nextMeal(db, today, minuteOf(now), table) : null,
    send: cooks && isTimeToSend(db, today, minuteOf(now), table),
    medicines: nextMedicines(db, today, now),
    chores: getChores(db, now).filter((c) => ['doing', 'late', 'due'].includes(c.state)),
    // Only for those who use it.
    water: getWaterSettings(db).remind || countGlasses(db, today) > 0,
    shopping: getShoppingNow(db),
    soon: comingUp(db, today, now),
  };
}

export const isQuiet = ({ medicines, chores, shopping, soon }: Hall) =>
  !medicines?.now && chores.length === 0 && shopping.length === 0 && soon.length === 0;

export function greetingAt(minute: number): string {
  if (minute < 4 * 60 || minute >= 17 * 60) return 'Good evening';
  return minute < 12 * 60 ? 'Good morning' : 'Good afternoon';
}
