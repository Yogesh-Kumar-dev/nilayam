/** `out` is with someone at the shops, and `bag` is home but not unpacked. */
export const NOTE_STATES = ['waiting', 'out', 'bag', 'done'] as const;
export type NoteState = (typeof NOTE_STATES)[number];
