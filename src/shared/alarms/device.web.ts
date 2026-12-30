import type { Alarm, AlarmAction, Answer, Answers } from './types';

// The browser is only for development. Nothing rings, but `nilayamAlarms` in the
// console lists what would, and /alarm?id=... opens any of them.
let alarms: Alarm[] = [];
let answers: Answer[] = [];
let count = 0;
const known = new Map<string, Alarm>();
const listeners = new Set<() => void>();

export const isSupported = true;
export const setAlarms = async (next: Alarm[], _waiting: string[], seen: number) => {
  if (seen !== count) return false;
  alarms = next;
  next.forEach((a) => known.set(a.id, a));
  (globalThis as { nilayamAlarms?: Alarm[] }).nilayamAlarms = alarms;
  return true;
};
export const getAnswers = async (): Promise<Answers> => ({ seen: count, answers });
export const clearAnswers = async (upTo: number) => {
  answers = answers.filter((a) => a.n > upTo);
};
export const getAlarm = (id: string): Alarm | null => known.get(id) ?? null;
export const answer = async (id: string, action: AlarmAction) => {
  answers = [...answers, { n: ++count, id, action, at: Date.now() }];
  listeners.forEach((listener) => listener());
};
export const silence = (_id: string) => {};
export const onAnswer = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const alarmReady = () => {};
export const alarmGone = () => {};
export const closeIfLocked = () => false;
export const isLocked = () => false;
export const unlock = async () => true;
export const canFillScreen = () => true;
export const openFillScreenSettings = () => {};
