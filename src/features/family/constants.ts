export const LINK_KINDS = ['parent', 'partner', 'sibling'] as const;

/** What someone can be to someone else when they are added. The rest is worked out. */
export const RELATIONS = [
  'son',
  'daughter',
  'wife',
  'husband',
  'father',
  'mother',
  'brother',
  'sister',
] as const;
export type Relation = (typeof RELATIONS)[number];

export const NOTE_KINDS = ['into', 'gift', 'size', 'favourite', 'moment', 'good'] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];

export const HELPER_ROLES = ['doctor', 'teacher'] as const;
export type HelperRole = (typeof HELPER_ROLES)[number];

export const SITES = [
  'instagram',
  'facebook',
  'youtube',
  'linkedin',
  'x',
  'snapchat',
  'telegram',
  'other',
] as const;
export type Site = (typeof SITES)[number];
