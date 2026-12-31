import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useToday } from '@/shared/lib/use-today';
import { RoomsScreen } from '@/shared/ui/rooms';

import { ChoresObject, ContactsObject, DatesObject, ThingsObject } from '../components/wall-objects';
import { ChoresTab } from './chores-tab';
import { ContactsTab } from './contacts-tab';
import { DatesTab } from './dates-tab';
import { ThingsTab } from './things-tab';

type Tab = 'things' | 'chores' | 'dates' | 'contacts';
const toTab = (tab?: string): Tab => (tab === 'chores' || tab === 'dates' || tab === 'contacts' ? tab : 'things');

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
        { key: 'things', label: 'Things', object: <ThingsObject /> },
        { key: 'chores', label: 'Chores', object: <ChoresObject /> },
        { key: 'dates', label: 'Dates', object: <DatesObject /> },
        { key: 'contacts', label: 'Contacts', object: <ContactsObject /> },
      ]}
      value={tab}
      onChange={setTab}
    >
      {tab === 'dates' && <DatesTab today={today} />}
      {tab === 'chores' && <ChoresTab today={today} />}
      {tab === 'contacts' && <ContactsTab />}
      {tab === 'things' && <ThingsTab today={today} />}
    </RoomsScreen>
  );
}
