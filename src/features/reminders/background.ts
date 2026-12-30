import {
  registerTaskAsync,
  type NotificationResponse,
  type NotificationTaskPayload,
} from 'expo-notifications';
import { defineTask } from 'expo-task-manager';
import { AppRegistry } from 'react-native';

import { getDb } from '@/shared/db/client';
import { toAction } from '@/shared/notifications/types';

import { handleResponse, syncReminders } from './sync';

const TASK = 'nilayam.notification-buttons';

const isResponse = (data: NotificationTaskPayload): data is NotificationResponse =>
  'actionIdentifier' in data;

/** Runs when a notification button is tapped while the app is closed or behind. */
defineTask<NotificationTaskPayload>(TASK, async ({ data }) => {
  if (!isResponse(data)) return;
  await handleResponse(await getDb(), {
    id: data.notification.request.identifier,
    action: toAction(data.actionIdentifier),
  });
});

registerTaskAsync(TASK).catch((error: unknown) =>
  console.warn('Notification buttons will open the app instead', error),
);

/** Runs when an alarm is answered while the app is closed. See `AnswerService.kt`. */
AppRegistry.registerHeadlessTask('NilayamAlarmAnswers', () => async () => {
  await syncReminders(await getDb());
});
