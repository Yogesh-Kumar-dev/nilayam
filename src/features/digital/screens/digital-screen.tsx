import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useToday } from '@/shared/lib/use-today';
import { RoomsScreen } from '@/shared/ui/rooms';

import { LimitsObject, ScreenTimeObject } from '../components/wall-objects';
import { LimitsTab } from './limits-tab';
import { ScreenTimeTab } from './screen-time-tab';

type Tab = 'time' | 'limits';

export function DigitalScreen() {
  const today = useToday();
  const params = useLocalSearchParams<{ tab?: Tab; from?: string }>();
  const wanted: Tab = params.tab === 'limits' ? 'limits' : 'time';
  const [tab, setTab] = useState<Tab>(wanted);

  // Tapping "Time's up" opens the limits.
  const [handled, setHandled] = useState(params.from);
  if (params.from !== handled) {
    setHandled(params.from);
    setTab(wanted);
  }

  return (
    <RoomsScreen
      room="digital"
      title="Digital"
      tabs={[
        { key: 'time', label: 'Screen time', object: <ScreenTimeObject /> },
        { key: 'limits', label: 'Limits', object: <LimitsObject /> },
      ]}
      value={tab}
      onChange={setTab}
    >
      {tab === 'time' && <ScreenTimeTab key={today} today={today} />}
      {tab === 'limits' && <LimitsTab />}
    </RoomsScreen>
  );
}
