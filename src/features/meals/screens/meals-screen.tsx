import { useState } from 'react';

import { ModuleScreen } from '@/shared/ui/module-screen';

import { DishesTab } from './dishes-tab';
import { TimesTab } from './times-tab';
import { WeekTab } from './week-tab';

const TABS = [
  { key: 'week', label: 'Week' },
  { key: 'dishes', label: 'Dishes' },
  { key: 'times', label: 'Times' },
] as const;

export function MealsScreen() {
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('week');
  return (
    <ModuleScreen title="Meals" tabs={TABS} value={tab} onChange={setTab}>
      {tab === 'week' && <WeekTab />}
      {tab === 'dishes' && <DishesTab />}
      {tab === 'times' && <TimesTab />}
    </ModuleScreen>
  );
}
