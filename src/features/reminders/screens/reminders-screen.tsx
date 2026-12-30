import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useToday } from '@/shared/lib/use-today';
import { RoomsScreen } from '@/shared/ui/rooms';

import { ChoresObject, DatesObject, WaterObject } from '../components/wall-objects';
import { ChoresTab } from './chores-tab';
import { DatesTab } from './dates-tab';
import { WaterTab } from './water-tab';

type Tab = 'dates' | 'water' | 'chores';
const toTab = (tab?: string): Tab => (tab === 'water' || tab === 'chores' ? tab : 'dates');

export function RemindersScreen() {
  const today = useToday();
  const params = useLocalSearchParams<{ tab?: Tab; from?: string }>();
  const [tab, setTab] = useState<Tab>(toTab(params.tab));

  // Tapping a notification opens the tab it is about.
  const [handled, setHandled] = useState(params.from);
  if (params.from !== handled) {
    setHandled(params.from);
    setTab(toTab(params.tab));
  }

  return (
    <RoomsScreen
      room="reminders"
      title="Reminders"
      tabs={[
        { key: 'dates', label: 'Dates', object: <DatesObject /> },
        { key: 'water', label: 'Water', object: <WaterObject key={today} today={today} /> },
        { key: 'chores', label: 'Chores', object: <ChoresObject /> },
      ]}
      value={tab}
      onChange={setTab}
    >
      {tab === 'dates' && <DatesTab today={today} />}
      {tab === 'chores' && <ChoresTab today={today} />}
      {tab === 'water' && <WaterTab key={today} today={today} />}
    </RoomsScreen>
  );
}
