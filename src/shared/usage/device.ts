import { requireOptionalNativeModule } from 'expo';

import type { PhoneApp, Spent, WatchedLimit } from './types';

// Our own module, in `modules/usage`. Missing from iPhones and Expo Go.
const native = requireOptionalNativeModule<{
  hasAccess(): boolean;
  openAccessSettings(): boolean;
  openAppInfo(): boolean;
  canCover(): boolean;
  openCoverSettings(): boolean;
  isDialer(app: string): boolean;
  getApps(): Promise<PhoneApp[]>;
  getUsage(bounds: number[]): Promise<Spent[]>;
  getIcon(app: string): Promise<string | null>;
  setLimits(json: string): Promise<void>;
}>('NilayamUsage');

export const isSupported = native !== null;
export const hasAccess = () => native?.hasAccess() ?? false;
/** Opens the phone's own switch. Only the person can turn it on. */
export const openAccessSettings = () => void native?.openAccessSettings();
export const openAppInfo = () => void native?.openAppInfo();
/** Whether Nilayam may show something over another app. Also a switch only the person can turn on. */
export const canCover = () => native?.canCover() ?? false;
export const openCoverSettings = () => void native?.openCoverSettings();
/** The phone's own calling app, which is never covered. */
export const isDialer = (app: string) => native?.isDialer(app) ?? false;
export const getApps = async () => (await native?.getApps()) ?? [];
/** Time for each app between each pair of times, oldest first. */
export const getUsage = async (bounds: number[]) => (await native?.getUsage(bounds)) ?? [];
export const getIcon = async (app: string) => (await native?.getIcon(app)) ?? null;
export const setLimits = async (limits: WatchedLimit[]) => native?.setLimits(JSON.stringify(limits));
