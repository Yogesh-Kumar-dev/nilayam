import { colors, rooms } from '@/shared/theme/colors';

import type { MoneyKind } from './constants';

type Look = { label: string; color: string; icon: string };

/** Drawn on a 24 by 24 grid. */
export const kinds: Record<MoneyKind, Look> = {
  groceries: {
    label: 'Groceries',
    color: rooms.money.accent,
    icon: 'M4 9h16l-2 11H6ZM8 9l3-5.5M16 9l-3-5.5M9.5 13v3.5M14.5 13v3.5',
  },
  eating: {
    label: 'Eating out',
    color: rooms.meals.walls[1],
    icon: 'M7 3.5v7M4.5 3.5V8a2.5 2.5 0 0 0 5 0V3.5M7 10.5v10M16.5 20.5v-17c-2.5 1-4 4-4 8.5h4',
  },
  travel: {
    label: 'Travel',
    color: rooms.health.accent,
    icon: 'M4 16.5v-4L6 7h12l2 5.5v4ZM4 12.5h16M6.5 16.5V19M17.5 16.5V19M7.5 14.5h.01M16.5 14.5h.01',
  },
  health: {
    label: 'Health',
    color: rooms.household.accent,
    icon: 'M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5Z',
  },
  bills: {
    label: 'Bills',
    color: colors.lit,
    icon: 'M13.5 3 5.5 13.5H12L10.5 21l8-10.5H12Z',
  },
  home: {
    label: 'Home',
    color: rooms.meals.walls[2],
    icon: 'M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5.5a2 2 0 0 1 4 0V20',
  },
  shopping: {
    label: 'Shopping',
    color: rooms.digital.walls[1],
    icon: 'M5.5 8h13l1 12.5h-15ZM8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5',
  },
  other: {
    label: 'Other',
    color: rooms.hall.accent,
    icon: 'M6 12h.01M12 12h.01M18 12h.01',
  },
};

type Known = { words: string[]; kind: MoneyKind; icon: string; color: string };
const known: Known[] = [
  {
    words: ['milk', 'curd', 'dairy'],
    kind: 'groceries',
    color: colors.background,
    icon: 'M9.5 3h5M10 3v4l-2.5 4v8a2 2 0 0 0 2 2h5a2 2 0 0 0 2-2v-8L14 7V3M7.5 13.5h9',
  },
  {
    words: ['wifi', 'internet', 'broadband'],
    kind: 'bills',
    color: rooms.health.walls[2],
    icon: 'M3.5 9.5a12.5 12.5 0 0 1 17 0M6.5 13a8 8 0 0 1 11 0M9.5 16.5a4 4 0 0 1 5 0M12 20v.01',
  },
  {
    words: ['newspaper', 'paper', 'magazine'],
    kind: 'other',
    color: rooms.hall.accent,
    icon: 'M4 5h13v15H6a2 2 0 0 1-2-2ZM17 9h3v9a2 2 0 0 1-3 0M7.5 9h6M7.5 13h6M7.5 16.5h3',
  },
  {
    words: ['gas', 'cylinder', 'lpg'],
    kind: 'bills',
    color: rooms.meals.walls[1],
    icon: 'M12 21c4 0 6.5-2.7 6.5-6.3 0-4.7-4.5-6-5-11.7-4 2.5-3.5 6-4.5 7.5-.8-.5-1.3-1.5-1.5-2.5-1.3 1.7-2 4-2 6.5C5.5 18.3 8 21 12 21Z',
  },
  {
    words: ['phone', 'mobile', 'recharge'],
    kind: 'bills',
    color: rooms.digital.accent,
    icon: 'M8 2.5h8a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2ZM11 18.5h2',
  },
  {
    words: ['water'],
    kind: 'bills',
    color: rooms.health.accent,
    icon: 'M12 3.5c4 4.5 6 7.7 6 10.5a6 6 0 0 1-12 0c0-2.8 2-6 6-10.5Z',
  },
];
const find = (name: string) => {
  const text = ` ${name.toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `;
  return known.find((k) => k.words.some((w) => text.includes(` ${w} `)));
};

/** The picture for something, by its name if we know it and else by its kind. */
export const lookOf = (kind: MoneyKind, name = ''): Pick<Look, 'color' | 'icon'> =>
  find(name) ?? kinds[kind];
/** What a name says it is for, such as Bills for "Wifi". */
export const guessKind = (name: string): MoneyKind | null => find(name)?.kind ?? null;

/** What money spent on a thing is for, until someone says otherwise. */
export const kindFor = (thing: string): MoneyKind => (thing === 'vehicle' ? 'travel' : 'home');
