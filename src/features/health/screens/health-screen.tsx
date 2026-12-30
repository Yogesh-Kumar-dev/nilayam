import { useState } from 'react';

import { useToday } from '@/shared/lib/use-today';
import { ModuleScreen } from '@/shared/ui/module-screen';

import { IssuesTab } from './issues-tab';
import { MedicinesTab } from './medicines-tab';
import { TodayTab } from './today-tab';

const TABS = [
  { key: 'today', label: 'Today' },
  { key: 'issues', label: 'Issues' },
  { key: 'medicines', label: 'Medicines' },
] as const;

export function HealthScreen() {
  const today = useToday();
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('today');
  return (
    <ModuleScreen title="Health" tabs={TABS} value={tab} onChange={setTab}>
      {tab === 'today' && <TodayTab key={today} today={today} />}
      {tab === 'issues' && <IssuesTab today={today} />}
      {tab === 'medicines' && <MedicinesTab today={today} />}
    </ModuleScreen>
  );
}
