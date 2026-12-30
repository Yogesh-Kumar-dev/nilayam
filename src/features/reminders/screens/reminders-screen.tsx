import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useToday } from '@/shared/lib/use-today';
import { RoomsScreen } from '@/shared/ui/rooms';

import { DatesObject, WaterObject } from '../components/wall-objects';
import { DatesTab } from './dates-tab';
import { WaterTab } from './water-tab';

type Tab = 'dates' | 'water';

export function RemindersScreen() {
  const today = useToday();
  const params = useLocalSearchParams<{ tab?: Tab; from?: string }>();
  const [tab, setTab] = useState<Tab>(params.tab === 'water' ? 'water' : 'dates');

  // Tapping a notification opens the tab it is about.
  const [handled, setHandled] = useState(params.from);
  if (params.from !== handled) {
    setHandled(params.from);
    setTab(params.tab === 'water' ? 'water' : 'dates');
  }

  return (
    <RoomsScreen
      room="reminders"
      title="Reminders"
      tabs={[
        { key: 'dates', label: 'Dates', object: <DatesObject /> },
        { key: 'water', label: 'Water', object: <WaterObject key={today} today={today} /> },
      ]}
      value={tab}
      onChange={setTab}
    >
      {tab === 'dates' && <DatesTab today={today} />}
      {tab === 'water' && <WaterTab key={today} today={today} />}
    </RoomsScreen>
  );
}
