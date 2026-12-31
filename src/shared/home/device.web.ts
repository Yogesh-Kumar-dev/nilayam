import type { Shortcut, WidgetView } from './types';

// The browser is only for development. `nilayamWidget` in the console has what it would show.
export const isSupported = true;
export const setShortcuts = async (_shortcuts: Shortcut[]) => {};
export const isWidgetUsed = () => true;
export const setWidget = async (views: WidgetView[]) => {
  (globalThis as { nilayamWidget?: WidgetView[] }).nilayamWidget = views;
};
export const addWidget = () => true;
