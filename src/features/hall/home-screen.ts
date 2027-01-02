import { countGlasses } from '@/features/health/water';
import { describeOff } from '@/features/meals/labels';
import { describeMeal, getNames } from '@/features/meals/plan/describe';
import { getSlots } from '@/features/meals/plan/slots';
import { getTable } from '@/features/meals/table';
import { getWaterSettings } from '@/features/reminders/settings';
import type { SyncDb } from '@/shared/db/types';
import { isWidgetUsed, setShortcuts, setWidget } from '@/shared/home/device';
import type { Shortcut, WidgetView } from '@/shared/home/types';
import { addDays, dayKey, formatTime, minuteOf, timeOn } from '@/shared/lib/dates';
import { getCooks } from '@/shared/profile/cook';
import { getDiet } from '@/shared/profile/diet';
import { colors, rooms } from '@/shared/theme/colors';
import { iconPaths } from '@/shared/ui/icon-paths';

import { nextMeal, STILL_EATING } from './today';

/** Without the app being opened, the widget is right for this long. */
const DAYS = 3;

/** Android shows four at most. */
const shortcuts: Shortcut[] = [
  {
    id: 'expense',
    label: 'Add an expense',
    url: 'nilayam://expense',
    icon: iconPaths.rupee,
    back: rooms.money.accent,
  },
  {
    id: 'water',
    label: 'Water',
    url: 'nilayam://water',
    icon: iconPaths.health,
    back: rooms.health.accent,
  },
  {
    id: 'meals',
    label: 'This week’s meals',
    url: 'nilayam://meals',
    icon: iconPaths.meals,
    back: rooms.meals.accent,
  },
  {
    id: 'shopping',
    label: 'Shopping note',
    url: 'nilayam://shopping-note',
    icon: iconPaths.basket,
    back: rooms.household.accent,
  },
].map((s) => ({ ...s, color: colors.foreground }));

/**
 * What the widget shows from now on, a view for each time it changes. Anyone who picks up
 * the phone can see it, so it has meals and water only, and never medicines or money.
 */
export function planWidget(db: SyncDb, now: number): WidgetView[] {
  const cooks = getCooks(db);
  const table = getTable(db, getDiet(db));
  const names = getNames(db);
  const water = getWaterSettings(db);
  const today = dayKey(new Date(now));
  const times = [
    now,
    ...Array.from({ length: DAYS }, (_, i) => addDays(today, i)).flatMap((day) => [
      timeOn(day, 0),
      ...getSlots(db)
        .filter((s) => s.enabled)
        .map((s) => timeOn(day, s.minuteOfDay + STILL_EATING)),
    ]),
  ];
  const from = [...new Set(times)].filter((t) => t >= now).sort((a, b) => a - b);

  const views = from.map((at): WidgetView => {
    const day = dayKey(new Date(at));
    const drunk = day === today ? countGlasses(db, today) : 0;
    const left = Math.max(0, water.goal - drunk);
    const counts = Array.from(
      { length: left + 1 },
      (_, i) => `${drunk + i} of ${water.goal} ${water.goal === 1 ? 'glass' : 'glasses'}`,
    );
    return {
      from: at,
      url: cooks ? 'nilayam://meals' : 'nilayam://',
      back: rooms.meals.tint,
      lines: cooks
        ? wordsFor(nextMeal(db, day, minuteOf(at), table), names)
        : [title('Nilayam'), { text: 'Tap to see what’s next' }],
      // Only for those who use it.
      ...((water.remind || countGlasses(db, today) > 0) && {
        foot: { counts, button: 'I drank one', id: `water:widget:${day}`, answer: 'drank' },
      }),
    };
  });
  const over: WidgetView = {
    from: timeOn(addDays(today, DAYS), 0),
    url: 'nilayam://',
    back: rooms.meals.tint,
    lines: [title('Open Nilayam'), { text: 'To see what’s next' }],
  };
  return [...views, over];
}

const title = (text: string) => ({ text, bold: true, size: 20 });

function wordsFor(meal: ReturnType<typeof nextMeal>, names: ReturnType<typeof getNames>) {
  if (meal === 'none') return [title('Plan your week’s meals'), { text: 'Nothing is planned yet' }];
  if (!meal) return [title('Nothing planned next')];
  const { place, tomorrow } = meal;
  const { slot, off } = place;
  const when = `${tomorrow ? `Tomorrow’s ${slot.name.toLowerCase()}` : slot.name}, ${formatTime(slot.minuteOfDay)}`;
  if (place.meal) {
    const { title: name, other, detail } = describeMeal(place.meal, names);
    return [{ text: when }, title(name), { text: other || detail }];
  }
  if (!off) return [{ text: when }, title('Not decided yet')];
  const instead = describeOff(off);
  return [{ text: when }, title(instead.title), { text: instead.detail ?? '' }];
}

let hadMeals: boolean | undefined;
/** Meals is only there for someone who cooks. Does nothing until that changes. */
export async function setUpShortcuts(db: SyncDb) {
  const cooks = getCooks(db);
  if (cooks === hadMeals) return;
  hadMeals = cooks;
  await setShortcuts(shortcuts.filter((s) => s.id !== 'meals' || cooks));
}

/** Does nothing while the widget isn't on the home screen. */
export async function syncWidget(db: SyncDb) {
  if (isWidgetUsed()) await setWidget(planWidget(db, Date.now()));
}
