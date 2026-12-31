import { requireOptionalNativeModule } from 'expo';

import type { Shortcut, WidgetView } from './types';

// Our own module, in `modules/home`. Missing from iPhones and Expo Go.
const native = requireOptionalNativeModule<{
  setShortcuts(json: string): Promise<void>;
  isWidgetUsed(): boolean;
  setWidget(json: string): Promise<void>;
  addWidget(): boolean;
}>('NilayamHome');

export const isSupported = native !== null;
export const setShortcuts = async (shortcuts: Shortcut[]) =>
  native?.setShortcuts(JSON.stringify(shortcuts));
/** Whether it is on the home screen. Without it there is nothing to work out. */
export const isWidgetUsed = () => native?.isWidgetUsed() ?? false;
export const setWidget = async (views: WidgetView[]) => native?.setWidget(JSON.stringify(views));
/** Asks the phone to add it. False if its home screen can't be asked. */
export const addWidget = () => native?.addWidget() ?? false;
