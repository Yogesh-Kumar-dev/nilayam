import { addDatabaseChangeListener } from 'expo-sqlite';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { setUpShortcuts } from '@/features/hall/home-screen';
import { useDb } from '@/shared/db/provider';
import { onAnswer } from '@/shared/alarms/device';
import { onResponse } from '@/shared/notifications/device';

import { handleResponse, syncReminders } from './sync';

const WAIT_MS = 500;

/** Keeps the phone's reminders up to date and handles taps on them. */
export function ReminderSync() {
  const db = useDb();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sync = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        void syncReminders(db).catch(() => {});
        void setUpShortcuts(db).catch(() => {});
      }, WAIT_MS);
    };
    sync();
    const changes = addDatabaseChangeListener(sync);
    const appState = AppState.addEventListener('change', (state) => state === 'active' && sync());
    const stopAnswers = onAnswer(() => void syncReminders(db).catch(() => {}));
    const stop = onResponse((response) => {
      if (response.action !== 'open') {
        void handleResponse(db, response).catch(() => {});
      } else if (response.id.startsWith('date:')) {
        router.navigate('/days');
      } else if (response.id.startsWith('gift:')) {
        router.navigate({ pathname: '/person', params: { id: response.id.split(':')[1] } });
      } else if (/^(reading|occasion):/.test(response.id)) {
        router.navigate('/devotion');
      } else if (response.id.startsWith('due:')) {
        router.navigate({ pathname: '/household', params: { tab: 'things', from: response.id } });
      } else if (response.id.startsWith('paper:')) {
        router.navigate({ pathname: '/digital', params: { tab: 'passwords', from: response.id } });
      } else if (/^(refill|count):/.test(response.id)) {
        router.navigate({ pathname: '/health', params: { tab: 'medicines', from: response.id } });
      } else if (response.id.startsWith('expenses:')) {
        router.navigate('/expense');
      } else if (response.id.startsWith('meals:')) {
        router.navigate('/send-meals');
      } else if (response.id.startsWith('bill:')) {
        router.navigate({ pathname: '/money', params: { tab: 'month', from: response.id } });
      } else {
        router.navigate({ pathname: '/health', params: { tab: 'today', from: response.id } });
      }
    });
    return () => {
      clearTimeout(timer);
      changes.remove();
      appState.remove();
      stop();
      stopAnswers();
    };
  }, [db]);

  return null;
}
