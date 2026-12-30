import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useToday } from '@/shared/lib/use-today';
import { RoomsScreen } from '@/shared/ui/rooms';

import { ReminderOffer } from '../components/reminder-offer';
import { IssuesObject, MedicinesObject, TodayObject } from '../components/wall-objects';
import { IssuesTab } from './issues-tab';
import { MedicinesTab } from './medicines-tab';
import { TodayTab } from './today-tab';

type Tab = 'today' | 'issues' | 'medicines';

export function HealthScreen() {
  const today = useToday();
  const [tab, setTab] = useState<Tab>('today');

  // Tapping a notification opens Today, whichever tab was open before.
  const { from } = useLocalSearchParams<{ from?: string }>();
  const [handled, setHandled] = useState(from);
  if (from !== handled) {
    setHandled(from);
    setTab('today');
  }

  return (
    <RoomsScreen
      room="health"
      title="Health"
      tabs={[
        { key: 'today', label: 'Today', object: <TodayObject key={today} today={today} /> },
        { key: 'issues', label: 'Issues', object: <IssuesObject /> },
        { key: 'medicines', label: 'Medicines', object: <MedicinesObject /> },
      ]}
      value={tab}
      onChange={setTab}
      extra={<ReminderOffer today={today} />}
    >
      {tab === 'today' && <TodayTab key={today} today={today} />}
      {tab === 'issues' && <IssuesTab today={today} />}
      {tab === 'medicines' && <MedicinesTab today={today} />}
    </RoomsScreen>
  );
}
