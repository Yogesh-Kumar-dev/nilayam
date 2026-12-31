export const DATE_KINDS = ['birthday', 'anniversary', 'other', 'remembrance'] as const;
export type DateKind = (typeof DATE_KINDS)[number];

/** When to be reminded of a date, as bits, with how many days before it is. */
export const NOTICES = [
  { bit: 1, days: 0, label: 'On the day' },
  { bit: 2, days: 1, label: '1 day before' },
  { bit: 4, days: 7, label: '1 week before' },
] as const;

export const CHORE_UNITS = ['once', 'day', 'week', 'month'] as const;
export type ChoreUnit = (typeof CHORE_UNITS)[number];
export const CHORE_OUTCOMES = ['done', 'skipped'] as const;
export type ChoreOutcome = (typeof CHORE_OUTCOMES)[number];

export const THING_KINDS = ['vehicle', 'home', 'appliance', 'gadget', 'other'] as const;
export type ThingKind = (typeof THING_KINDS)[number];

/** When to be reminded that something is due, as bits, with how many days before it is. */
export const DUE_NOTICES = [
  { bit: 8, days: 30, label: '1 month before', when: 'in a month' },
  { bit: 4, days: 7, label: '1 week before', when: 'in a week' },
  { bit: 2, days: 1, label: '1 day before', when: 'tomorrow' },
  { bit: 1, days: 0, label: 'On the day', when: 'today' },
] as const;
export const USUAL_NOTICES = 8 | 4 | 1;

export const CONTACT_GROUPS = ['help', 'health', 'people', 'places'] as const;
export type ContactGroup = (typeof CONTACT_GROUPS)[number];
export const groupLabels: Record<ContactGroup, string> = {
  help: 'Help',
  health: 'Health',
  people: 'Friends and others',
  places: 'Places',
};
/** For police, fire and ambulance anywhere in India. */
export const EMERGENCY = '112';
