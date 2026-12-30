import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useToday } from '@/shared/lib/use-today';
import { ModuleScreen } from '@/shared/ui/module-screen';

import { IssuesTab } from './issues-tab';
import { MedicinesTab } from './medicines-tab';
import { ReminderOffer } from '../components/reminder-offer';
import { TodayTab } from './today-tab';

const TABS = [
  { key: 'today', label: 'Today' },
  { key: 'issues', label: 'Issues' },
  { key: 'medicines', label: 'Medicines' },
] as const;

export function HealthScreen() {
  const today = useToday();
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('today');

  // Tapping a notification opens Today, whichever tab was open before.
  const { from } = useLocalSearchParams<{ from?: string }>();
  const [handled, setHandled] = useState(from);
  if (from !== handled) {
    setHandled(from);
    setTab('today');
  }

  return (
    <ModuleScreen title="Health" tabs={TABS} value={tab} onChange={setTab}>
      {tab === 'today' && <TodayTab key={today} today={today} />}
      {tab === 'issues' && <IssuesTab today={today} />}
      {tab === 'medicines' && <MedicinesTab today={today} />}
      <ReminderOffer today={today} />
    </ModuleScreen>
  );
}
