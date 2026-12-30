import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useToday } from '@/shared/lib/use-today';
import { ModuleScreen } from '@/shared/ui/module-screen';

import { DatesTab } from './dates-tab';
import { WaterTab } from './water-tab';

const TABS = [
  { key: 'dates', label: 'Dates' },
  { key: 'water', label: 'Water' },
] as const;

type Tab = (typeof TABS)[number]['key'];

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
    <ModuleScreen title="Reminders" tabs={TABS} value={tab} onChange={setTab}>
      {tab === 'dates' && <DatesTab today={today} />}
      {tab === 'water' && <WaterTab key={today} today={today} />}
    </ModuleScreen>
  );
}
