import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useToday } from '@/shared/lib/use-today';
import { RoomsScreen } from '@/shared/ui/rooms';

import { LimitsObject, PasswordsObject, ScreenTimeObject } from '../components/wall-objects';
import { LimitsTab } from './limits-tab';
import { PasswordsTab } from './passwords-tab';
import { ScreenTimeTab } from './screen-time-tab';

type Tab = 'time' | 'limits' | 'passwords';

export function DigitalScreen() {
  const today = useToday();
  const params = useLocalSearchParams<{ tab?: Tab; from?: string }>();
  const wanted: Tab = params.tab === 'limits' || params.tab === 'passwords' ? params.tab : 'time';
  const [tab, setTab] = useState<Tab>(wanted);

  // Tapping a notification opens the room it is about.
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
        { key: 'passwords', label: 'Locked', object: <PasswordsObject /> },
      ]}
      value={tab}
      onChange={setTab}
    >
      {tab === 'time' && <ScreenTimeTab key={today} today={today} />}
      {tab === 'limits' && <LimitsTab />}
      {tab === 'passwords' && <PasswordsTab />}
    </RoomsScreen>
  );
}
