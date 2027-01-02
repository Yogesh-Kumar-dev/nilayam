import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Linking } from 'react-native';

import {
  toAction,
  type Category,
  type Reminder,
  type Response,
  type Scheduled,
  type Status,
} from './types';

const CHANNELS = {
  medicines: { name: 'Medicines', importance: AndroidImportance.HIGH },
  reminders: { name: 'Birthdays and water', importance: AndroidImportance.DEFAULT },
};

/** Buttons work without opening the app. See `background.ts`. */
const button = (identifier: string, buttonTitle: string) => ({
  identifier,
  buttonTitle,
  options: { opensAppToForeground: false },
});

const BUTTONS: Record<Exclude<Category, 'plain'>, ReturnType<typeof button>[]> = {
  dose: [button('taken', 'Taken'), button('snooze', 'In 10 minutes')],
  late: [button('taken', 'Taken'), button('skip', 'Skip')],
  water: [button('drank', 'I drank a glass')],
  // Buying more needs a number, so that one opens the app.
  refill: [
    { identifier: 'bought', buttonTitle: 'I bought more', options: { opensAppToForeground: true } },
    button('later', 'Tomorrow'),
  ],
};

let ready: Promise<void> | undefined;

/** Channels must exist before Android will ask for permission. */
export function setUpNotifications(): Promise<void> {
  ready ??= (async () => {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    for (const [id, channel] of Object.entries(CHANNELS)) {
      await Notifications.setNotificationChannelAsync(id, channel);
    }
    for (const [id, buttons] of Object.entries(BUTTONS)) {
      await Notifications.setNotificationCategoryAsync(id, buttons);
    }
  })().catch((error: unknown) => {
    ready = undefined;
    throw error;
  });
  return ready;
}

export async function getStatus(): Promise<Status> {
  const [permission, exact] = await Promise.all([
    Notifications.getPermissionsAsync(),
    Notifications.getExactAlarmPermissionsAsync(),
  ]);
  return { allowed: permission.granted, canAsk: permission.canAskAgain, exact: exact.granted };
}

/** Asks for permission, or opens the phone's settings once Android stops asking. */
export async function askToNotify(): Promise<boolean> {
  await setUpNotifications();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) {
    await Linking.openSettings();
    return false;
  }
  return (await Notifications.requestPermissionsAsync()).granted;
}

export async function askForExactTimes(): Promise<void> {
  await Notifications.requestExactAlarmPermissionsAsync();
}

export async function getScheduled(): Promise<Scheduled[]> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  return all.map(({ identifier, content }) => ({
    id: identifier,
    signature: String(content.data?.signature ?? ''),
  }));
}

export async function schedule(reminder: Reminder, signature: string): Promise<void> {
  const { id, at, title, body, category, urgent } = reminder;
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: {
      title,
      body,
      sound: true,
      data: { signature },
      ...(category === 'plain' ? {} : { categoryIdentifier: category }),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: at,
      channelId: urgent ? 'medicines' : 'reminders',
      delivery: urgent ? 'alarmClock' : 'bestEffort',
    },
  });
}

export const cancel = (id: string) => Notifications.cancelScheduledNotificationAsync(id);

/** Takes a shown notification off the screen. */
export const dismiss = (id: string) => Notifications.dismissNotificationAsync(id);

/** Passes on taps, including the one that opened the app. */
export function onResponse(handle: (response: Response) => void): () => void {
  const pass = (response: Notifications.NotificationResponse) => {
    Notifications.clearLastNotificationResponse();
    handle({
      id: response.notification.request.identifier,
      action: toAction(response.actionIdentifier),
    });
  };
  const last = Notifications.getLastNotificationResponse();
  if (last) pass(last);
  const subscription = Notifications.addNotificationResponseReceivedListener(pass);
  return () => subscription.remove();
}
