import type { AlarmPlan } from '@/shared/alarms/types';

export type Category = 'dose' | 'late' | 'water' | 'refill' | 'plain';
export type Action = 'taken' | 'snooze' | 'skip' | 'drank' | 'later' | 'open';

export type Reminder = {
  /** Says what it is about, so a tap can be handled without anything else. */
  id: string;
  /** When to show it, in milliseconds. */
  at: number;
  title: string;
  body: string;
  category: Category;
  /** Delivered like an alarm clock, which phones don't delay to save battery. */
  urgent: boolean;
  /** Rings through our own alarms instead, on phones that have them. */
  alarm?: AlarmPlan;
};

export type Scheduled = { id: string; signature: string };
export type Status = { allowed: boolean; canAsk: boolean; exact: boolean };
export type Response = { id: string; action: Action };

/**
 * Changes whenever the reminder does, or once the phone allows exact times, so an
 * outdated one is replaced.
 */
export const signatureOf = (
  { at, title, body, category, urgent }: Reminder,
  { exact }: Pick<Status, 'exact'>,
) => JSON.stringify([at, title, body, category, urgent, exact]);

const ACTIONS: readonly string[] = ['taken', 'snooze', 'skip', 'drank', 'later'];
export const toAction = (identifier: string): Action =>
  ACTIONS.includes(identifier) ? (identifier as Action) : 'open';
