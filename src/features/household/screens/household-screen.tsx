import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { DevotionTab } from '@/features/devotion/screens/devotion-tab';
import { getDevotionSettings } from '@/features/devotion/settings';
import { useQuery } from '@/shared/db/use-query';
import { useToday } from '@/shared/lib/use-today';
import { RoomsScreen } from '@/shared/ui/rooms';

import { ChoresObject, ContactsObject, DevotionObject, ThingsObject } from '../components/wall-objects';
import { ChoresTab } from './chores-tab';
import { PeopleTab } from './people-tab';
import { ThingsTab } from './things-tab';

type Tab = 'things' | 'chores' | 'devotion' | 'people';
const toTab = (tab?: string): Tab => 
  tab === 'chores' || tab === 'devotion' || tab === 'people' ? tab : 'things';

export function HouseholdScreen() {
  const today = useToday();
  const params = useLocalSearchParams<{ tab?: Tab; from?: string }>();
  const devotion = useQuery(getDevotionSettings).room;
  const [chosen, setTab] = useState<Tab>(toTab(params.tab));
  // Its door may have been taken away.
  const tab = chosen === 'devotion' && !devotion ? 'things' : chosen;

  // Tapping a notification opens the tab it is about.
  const [handled, setHandled] = useState(params.from);
  if (params.from !== handled) {
    setHandled(params.from);
    setTab(toTab(params.tab));
  }

  return (
    <RoomsScreen
      room="household"
      title="Household"
      tabs={[
        { key: 'things', label: 'Things', object: <ThingsObject />, wall: 0 },
        { key: 'chores', label: 'Chores', object: <ChoresObject />, wall: 1 },
        ...(devotion
          ? [{ key: 'devotion', label: 'Devotion', object: <DevotionObject />, wall: 2 } as const]
          : []),
        { key: 'people', label: 'People', object: <ContactsObject />, wall: 3 },
      ]}
      value={tab}
      onChange={setTab}
    >
      {tab === 'devotion' && <DevotionTab key={today} today={today} onHide={() => setTab('things')} />}
      {tab === 'chores' && <ChoresTab today={today} />}
      {tab === 'people' && <PeopleTab key={today} today={today} />}
      {tab === 'things' && <ThingsTab today={today} />}
    </RoomsScreen>
  );
}
