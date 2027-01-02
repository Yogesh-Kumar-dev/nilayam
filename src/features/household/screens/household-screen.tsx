import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { ShoppingTab } from '@/features/shopping/screens/shopping-tab';
import { useToday } from '@/shared/lib/use-today';
import { RoomsScreen } from '@/shared/ui/rooms';

import { ChoresObject, ContactsObject, ShoppingObject, ThingsObject } from '../components/wall-objects';
import { ChoresTab } from './chores-tab';
import { PeopleTab } from './people-tab';
import { ThingsTab } from './things-tab';

type Tab = 'things' | 'chores' | 'shopping' | 'people';
const toTab = (tab?: string): Tab => 
  tab === 'chores' || tab === 'shopping' || tab === 'people' ? tab : 'things';

export function HouseholdScreen() {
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
      room="household"
      title="Household"
      tabs={[
        { key: 'things', label: 'Things', object: <ThingsObject />, wall: 0 },
        { key: 'chores', label: 'Chores', object: <ChoresObject />, wall: 1 },
        { key: 'shopping', label: 'Shopping', object: <ShoppingObject />, wall: 2 },
        { key: 'people', label: 'People', object: <ContactsObject />, wall: 3 },
      ]}
      value={tab}
      onChange={setTab}
    >
      {tab === 'shopping' && <ShoppingTab />}
      {tab === 'chores' && <ChoresTab today={today} />}
      {tab === 'people' && <PeopleTab key={today} today={today} />}
      {tab === 'things' && <ThingsTab today={today} />}
    </RoomsScreen>
  );
}
