import { useState } from 'react';

import { useDb } from '@/shared/db/provider';
import { addDays, daysBetween, formatDayFrom } from '@/shared/lib/dates';
import { useToday } from '@/shared/lib/use-today';
import { DateSheet } from '@/shared/ui/date-sheet';
import { FormScreen, ValueRow } from '@/shared/ui/form';
import { goBack } from '@/shared/ui/screen-header';
import { Text } from '@/shared/ui/text';

import { getRegulars, skipAway } from '../regulars';

export function AwayForm() {
  const db = useDb();
  const today = useToday();
  const [from, setFrom] = useState(() => addDays(today, 1));
  const [to, setTo] = useState(() => addDays(today, 3));
  const [sheet, setSheet] = useState<'from' | 'to' | null>(null);
  const [names] = useState(() =>
    getRegulars(db)
      .filter((r) => r.unit === 'day' && r.endedOn === null)
      .map((r) => r.name),
  );
  const days = daysBetween(from, to) + 1;
  return (
    <FormScreen
      room="money"
      title="Going away"
      saveLabel={`Skip ${days} ${days === 1 ? 'day' : 'days'}`}
      missing={names.length === 0 ? 'Nothing comes every day.' : null}
      onSave={() => {
        skipAway(db, from, to);
        goBack();
      }}
    >
      <ValueRow
        label="First day away"
        value={formatDayFrom(from, today)}
        onPress={() => setSheet('from')}
      />
      <ValueRow
        label="Last day away"
        value={formatDayFrom(to, today)}
        onPress={() => setSheet('to')}
      />
      <Text className="px-1 text-sub text-muted">
        This skips {names.join(', ')}. Remember to tell whoever brings them. Monthly bills, such as
        wifi, stay.
      </Text>
      <DateSheet
        key={sheet}
        open={sheet !== null}
        title={sheet === 'to' ? 'Last day away' : 'First day away'}
        value={sheet === 'to' ? to : from}
        min={sheet === 'to' ? from : undefined}
        onClose={() => setSheet(null)}
        onSave={(day) => {
          if (sheet === 'to') setTo(day);
          else {
            setFrom(day);
            if (to < day) setTo(day);
          }
          setSheet(null);
        }}
      />
    </FormScreen>
  );
}
