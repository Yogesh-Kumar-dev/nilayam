import { colors, rooms } from '@/shared/theme/colors';

import type { ContactGroup } from './constants';

type Role = {
  label: string;
  group: ContactGroup;
  /** Drawn on a 24 by 24 grid. */
  icon: string;
  /** Other words people use, in lower case. */
  words?: string[];
};

/** Who and what we have a picture for. People get their first letter instead. */
export const roles: Role[] = [
  { label: 'Plumber', group: 'help', icon: 'M15.5 4a5 5 0 0 0-5 6.8L4 17.3 6.7 20l6.5-6.5A5 5 0 0 0 19.8 7l-3 3L14 7.2l3-3A5 5 0 0 0 15.5 4Z' },
  { label: 'Electrician', group: 'help', words: ['electricals', 'electrical'], icon: 'M13.5 3 5.5 13.5H12L10.5 21l8-10.5H12Z' },
  { label: 'Carpenter', group: 'help', icon: 'M4.5 4.5H15a4.5 4.5 0 0 1 4.5 4.5H15v1H4.5ZM8.5 10h4v10.5h-4Z' },
  { label: 'Mechanic', group: 'help', words: ['garage', 'service centre', 'service center'], icon: 'M4 16.5v-4L6 7h12l2 5.5v4ZM4 12.5h16M6.5 16.5V19M17.5 16.5V19M7.5 14.5h.01M16.5 14.5h.01' },
  { label: 'Gas', group: 'help', words: ['lpg', 'cylinder', 'gas agency'], icon: 'M12 21c4 0 6.5-2.7 6.5-6.3 0-4.7-4.5-6-5-11.7-4 2.5-3.5 6-4.5 7.5-.8-.5-1.3-1.5-1.5-2.5-1.3 1.7-2 4-2 6.5C5.5 18.3 8 21 12 21Z' },
  { label: 'Cleaner', group: 'help', words: ['maid', 'housekeeping', 'cleaning'], icon: 'M17.5 3 12 11.5M8.5 10.5l6.5 4-2 6.5H4.5ZM9 16.5 7.5 21' },
  { label: 'Cook', group: 'help', words: ['chef'], icon: 'M4 10.5h16v5a4.5 4.5 0 0 1-4.5 4.5h-7A4.5 4.5 0 0 1 4 15.5ZM2.5 10.5h19M9 7c0-1.5 1.5-1.5 1.5-3M13.5 7c0-1.5 1.5-1.5 1.5-3' },
  { label: 'Driver', group: 'help', words: ['taxi', 'cab', 'auto'], icon: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM3.5 11l6.5.5M20.5 11l-6.5.5M12 14v6.5' },
  { label: 'Security', group: 'help', words: ['guard', 'watchman', 'gate'], icon: 'M12 3.5 19 6v5.5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6ZM9 12l2.2 2.2L15.5 10' },
  { label: 'Milk', group: 'help', words: ['milkman', 'dairy'], icon: 'M9.5 3h5M10 3v4l-2.5 4v8a2 2 0 0 0 2 2h5a2 2 0 0 0 2-2v-8L14 7V3M7.5 13.5h9' },
  { label: 'Internet', group: 'help', words: ['wifi', 'broadband', 'cable'], icon: 'M3.5 9.5a12.5 12.5 0 0 1 17 0M6.5 13a8 8 0 0 1 11 0M9.5 16.5a4 4 0 0 1 5 0M12 20v.01' },
  { label: 'Doctor', group: 'health', words: ['dr', 'physician', 'clinic', 'paediatrician', 'specialist'], icon: 'M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5Z' },
  { label: 'Dentist', group: 'health', words: ['dental'], icon: 'M8 4c-2.5 0-4 2-4 4.5 0 3.5 1.8 4.5 2.3 8C6.7 19 7 20.5 8.3 20.5c2 0 1.2-6 3.7-6s1.7 6 3.7 6c1.3 0 1.6-1.5 2-4 .5-3.5 2.3-4.5 2.3-8C20 6 18.5 4 16 4c-1.8 0-2.5 1-4 1s-2.2-1-4-1Z' },
  { label: 'Hospital', group: 'health', words: ['nursing home'], icon: 'M5 20.5V5.5A1.5 1.5 0 0 1 6.5 4h11A1.5 1.5 0 0 1 19 5.5v15ZM12 7v6M9 10h6M10 20.5V17h4v3.5' },
  { label: 'Pharmacy', group: 'health', words: ['chemist', 'medical', 'medicals'], icon: 'M10.5 19.5a4.2 4.2 0 0 1-6-6l9-9a4.2 4.2 0 0 1 6 6ZM9 9l6 6' },
  { label: 'Lab', group: 'health', words: ['diagnostics', 'laboratory', 'scan'], icon: 'M9 3.5h6M10 3.5V10l-5 8a1.7 1.7 0 0 0 1.5 2.5h11A1.7 1.7 0 0 0 19 18l-5-8V3.5M7.5 15h9' },
  { label: 'Home', group: 'places', words: ['flat', 'house', 'apartment'], icon: 'M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5.5a2 2 0 0 1 4 0V20' },
  { label: 'Office', group: 'places', words: ['work'], icon: 'M3.5 8.5h17V19h-17ZM9 8.5V5h6v3.5M3.5 13h17' },
  { label: 'School', group: 'places', words: ['college', 'tuition'], icon: 'M12 5 2.5 9.5 12 14l9.5-4.5ZM6.5 11.5V17c3 2.5 8 2.5 11 0v-5.5M21.5 9.5V15' },
  { label: 'Temple', group: 'places', words: ['mandir', 'mandiram', 'gudi', 'devalayam', 'alayam', 'church', 'mosque', 'gurudwara'], icon: 'M12 2.5v3M7.5 11 12 5.5 16.5 11ZM5 11h14v3.5H5ZM6 14.5v6h12v-6M10.5 20.5V17h3v3.5' },
  { label: 'Bank', group: 'places', words: ['atm'], icon: 'M3.5 9.5 12 4l8.5 5.5ZM6 12.5v5M10 12.5v5M14 12.5v5M18 12.5v5M3.5 20.5h17' },
  { label: 'Shop', group: 'places', words: ['store', 'market', 'grocery', 'supermarket'], icon: 'M5.5 8h13l1 12.5h-15ZM8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5' },
];

const tidy = (text: string) => ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
const find = (text: string) => {
  const words = tidy(text);
  return roles.find((r) =>
    [r.label.toLowerCase(), ...(r.words ?? [])].some((word) => words.includes(` ${word} `)),
  );
};

const PIN = 'M12 21c4.5-5 7-8.3 7-11.5a7 7 0 0 0-14 0C5 12.7 7.5 16 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z';
const DOORS = [rooms.health.walls[1], rooms.digital.walls[1], rooms.meals.walls[2], rooms.health.walls[2]];
const doorOf: Record<ContactGroup, string> = {
  help: rooms.health.accent,
  health: rooms.household.accent,
  people: DOORS[0],
  places: colors.lit,
};

/** A temple in the address book, by what it is or else by its name. */
export const isTemple = ({ group, role, name }: Who) =>
  group === 'places' && (find(role) ?? find(name))?.label === 'Temple';

type Who = { group: ContactGroup; name: string; role: string };
export type Face = { icon: string } | { letter: string };

/** What stands in the doorway beside a name. */
export function faceOf({ group, name, role }: Who): Face & { color: string } {
  // Someone called Shop is still a person, so people only go by letter.
  const known = group === 'people' ? undefined : (find(role) ?? find(name));
  if (known) return { icon: known.icon, color: doorOf[group] };
  if (group === 'places') return { icon: PIN, color: doorOf.places };
  const letter = [...name.trim()][0]?.toUpperCase() ?? '?';
  const color = group === 'people' ? DOORS[(letter.codePointAt(0) ?? 0) % DOORS.length] : doorOf[group];
  return { letter, color };
}

export const rolesIn = (group: ContactGroup) => roles.filter((r) => r.group === group);
/** The group a name says it belongs in, such as Help for "Ramesh plumber". */
export const guessGroup = (name: string): ContactGroup | null => find(name)?.group ?? null;
/** What a name says someone does. */
export const guessRole = (name: string) => find(name)?.label ?? '';
