import type { PhoneApp, Spent, WatchedLimit } from './types';

// The browser is only for development. It has made-up apps and times, and
// `nilayamLimits` in the console shows what a phone would be watching.
const APPS: PhoneApp[] = [
  { app: 'demo.clipster', name: 'Clipster' },
  { app: 'demo.chatly', name: 'Chatly' },
  { app: 'demo.framely', name: 'Framely' },
  { app: 'demo.newsdesk', name: 'Newsdesk' },
  { app: 'demo.tilefall', name: 'Tilefall' },
  { app: 'demo.mapwise', name: 'Mapwise' },
  { app: 'demo.tunebox', name: 'Tunebox' },
  { app: 'demo.camera', name: 'Camera' },
];
const MINUTES = [45, 38, 22, 17, 12, 6, 4, 0.5];
let access = false;
let cover = false;

export const isSupported = true;
export const hasAccess = () => access;
export const openAccessSettings = () => {
  access = true;
  document.dispatchEvent(new Event('visibilitychange'));
};
export const openAppInfo = () => {};
export const canCover = () => cover;
export const openCoverSettings = () => {
  cover = true;
  document.dispatchEvent(new Event('visibilitychange'));
};
export const isDialer = (_app: string) => false;
export const getApps = async () => APPS;
export const getUsage = async (bounds: number[]): Promise<Spent[]> =>
  bounds.slice(1).map((end, i) => {
    const share = (end - bounds[i]) / 86_400_000;
    const busy = i === bounds.length - 2 ? 1 : (1 + ((i * 3) % 5) / 4) * share;
    return Object.fromEntries(APPS.map(({ app }, n) => [app, MINUTES[n] * busy * 60_000]));
  });
export const getIcon = async (_app: string): Promise<string | null> => null;
export const setLimits = async (limits: WatchedLimit[]) => {
  (globalThis as { nilayamLimits?: WatchedLimit[] }).nilayamLimits = limits;
};
