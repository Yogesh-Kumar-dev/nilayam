import { useState } from 'react';

import { weekdayOf } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { RoomsScreen } from '@/shared/ui/rooms';

import { DishesObject, TimesObject, WeekObject } from '../components/wall-objects';
import { DishesTab } from './dishes-tab';
import { TimesTab } from './times-tab';
import { WeekTab } from './week-tab';

type Tab = 'week' | 'dishes' | 'times';

export function MealsScreen() {
  const today = useToday();
  const [tab, setTab] = useState<Tab>('week');
  return (
    <RoomsScreen
      room="meals"
      title="Meals"
      tabs={[
        { key: 'week', label: 'Week', object: <WeekObject weekday={weekdayOf(today)} /> },
        { key: 'dishes', label: 'Dishes', object: <DishesObject /> },
        { key: 'times', label: 'Times', object: <TimesObject /> },
      ]}
      value={tab}
      onChange={setTab}
    >
      {/* A new day starts again from today. */}
      {tab === 'week' && <WeekTab key={today} today={today} onDishes={() => setTab('dishes')} />}
      {tab === 'dishes' && <DishesTab />}
      {tab === 'times' && <TimesTab />}
    </RoomsScreen>
  );
}
