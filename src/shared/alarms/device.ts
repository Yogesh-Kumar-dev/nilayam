import { requireOptionalNativeModule } from 'expo';

import type { Alarm, AlarmAction, Answer, Answers } from './types';

// Our own module, in `modules/alarm`. Missing from iPhones and Expo Go.
const native = requireOptionalNativeModule<{
  setAlarms(json: string): Promise<boolean>;
  getAnswers(): Promise<{ seen: number; answers: string }>;
  clearAnswers(upTo: number): Promise<void>;
  getAlarm(id: string): string | null;
  answer(id: string, action: string): Promise<void>;
  silence(id: string): void;
  ready(): void;
  hide(): void;
  close(): boolean;
  isLocked(): boolean;
  unlock(): Promise<boolean>;
  canFillScreen(): boolean;
  openFillScreenSettings(): void;
  addListener(event: 'answer', listener: () => void): { remove(): void };
}>('NilayamAlarm');

export const isSupported = native !== null;

/**
 * Swaps in a new plan. `waiting` are alarms that have rung and are still unanswered.
 * False means there are newer answers than `seen`, so the plan must be made again.
 */
export const setAlarms = async (alarms: Alarm[], waiting: string[], seen: number) =>
  (await native?.setAlarms(JSON.stringify({ alarms, waiting, seen }))) ?? true;

/** Answers given on the alarm or its notification that aren't in the database yet. */
export async function getAnswers(): Promise<Answers> {
  const found = await native?.getAnswers();
  return found
    ? { seen: found.seen, answers: JSON.parse(found.answers) as Answer[] }
    : { seen: 0, answers: [] };
}
export const clearAnswers = async (upTo: number) => native?.clearAnswers(upTo);

/** The alarm on screen, or null once it has been answered. */
export function getAlarm(id: string): Alarm | null {
  const json = native?.getAlarm(id);
  return json ? (JSON.parse(json) as Alarm) : null;
}
export const answer = async (id: string, action: AlarmAction) => native?.answer(id, action);
/** Stops the noise. It still comes back if nobody answers. */
export const silence = (id: string) => native?.silence(id);
export const onAnswer = (listener: () => void) => {
  const subscription = native?.addListener('answer', listener);
  return () => subscription?.remove();
};

// The alarm may show over a locked screen, and nothing else in the app may.
export const alarmReady = () => native?.ready();
export const alarmGone = () => native?.hide();
/** Goes back to the lock screen if the phone is locked. True if it was. */
export const closeIfLocked = () => native?.close() ?? false;
export const isLocked = () => native?.isLocked() ?? false;
export const unlock = async () => (await native?.unlock()) ?? true;

export const canFillScreen = () => native?.canFillScreen() ?? true;
export const openFillScreenSettings = () => native?.openFillScreenSettings();
