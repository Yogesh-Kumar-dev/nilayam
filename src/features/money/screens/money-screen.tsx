import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { MONTHS } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { RoomsScreen } from '@/shared/ui/rooms';

import { ExpensesObject, MonthObject, RegularsObject } from '../components/wall-objects';
import type { MoneyKind } from '../constants';
import { ExpensesTab } from './expenses-tab';
import { MonthTab } from './month-tab';
import { RegularsTab } from './regulars-tab';

type Tab = 'month' | 'expenses' | 'regulars';

export function MoneyScreen() {
  const today = useToday();
  const { from } = useLocalSearchParams<{ tab?: Tab; from?: string }>();
  const [tab, setTab] = useState<Tab>('month');
  /** Set by tapping where the money went. */
  const [kind, setKind] = useState<MoneyKind | null>(null);
  const [everyday, setEveryday] = useState(false);

  // Tapping "How much was it?" opens this month, where it is asked.
  const [handled, setHandled] = useState(from);
  if (from !== handled) {
    setHandled(from);
    setTab('month');
  }

  return (
    <RoomsScreen
      room="money"
      title="Money"
      tabs={[
        // The month on the calendar, even when the budget starts on another day.
        { key: 'month', label: MONTHS[Number(today.slice(5, 7)) - 1], object: <MonthObject /> },
        { key: 'expenses', label: 'Expenses', object: <ExpensesObject /> },
        { key: 'regulars', label: 'Regulars', object: <RegularsObject /> },
      ]}
      value={tab}
      onChange={(next) => {
        setKind(null);
        setTab(next);
      }}
    >
      {tab === 'month' && (
        <MonthTab
          key={today}
          today={today}
          onRegulars={() => setTab('regulars')}
          onKind={(chosen, withoutRegulars) => {
            setKind(chosen);
            setEveryday(withoutRegulars);
            setTab('expenses');
          }}
        />
      )}
      {tab === 'expenses' && (
        <ExpensesTab
          key={today}
          today={today}
          kind={kind}
          everyday={everyday}
          onKind={setKind}
        />
      )}
      {tab === 'regulars' && <RegularsTab key={today} today={today} />}
    </RoomsScreen>
  );
}
