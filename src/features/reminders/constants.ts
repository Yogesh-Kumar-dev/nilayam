/** `alarm` comes back if nobody answers, `once` rings a few seconds, `notify` doesn't ring. */
export const RINGS = ['alarm', 'once', 'notify'] as const;
export type Ring = (typeof RINGS)[number];
export const ringOptions: { value: Ring; label: string }[] = [
  { value: 'alarm', label: 'Alarm' },
  { value: 'once', label: 'Rings once' },
  { value: 'notify', label: 'Notification' },
];
