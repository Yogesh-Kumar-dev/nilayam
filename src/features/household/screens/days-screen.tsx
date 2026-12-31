import { router } from 'expo-router';
import { Fragment } from 'react';

import { BlockedNotice } from '@/features/reminders/components/blocked-notice';
import { getReminderSettings } from '@/features/reminders/settings';
import { useQuery } from '@/shared/db/use-query';
import { useToday } from '@/shared/lib/use-today';
import { useNotificationStatus } from '@/shared/notifications/use-status';
import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/empty';
import { TaskScreen } from '@/shared/ui/task-screen';
import { GroupTitle } from '@/shared/ui/tile';

import { DateTile } from '../components/date-tile';
import { getContacts } from '../contacts';
import { getUpcoming } from '../dates';

const SOON = 30;
const add = () => router.push('/special-date');

/** Every birthday, anniversary and yearly day, soonest first. */
export function DaysScreen() {
  const today = useToday();
  const { status, refresh } = useNotificationStatus();
  const { dates, remind, numbers } = useQuery((d) => ({
    dates: getUpcoming(d, today),
    numbers: new Map(getContacts(d).map((c) => [c.id, c.phones[0]?.number])),
    remind: getReminderSettings(d).dates,
  }));

  if (dates.length === 0) {
    return (
      <TaskScreen room="household" title="Days to remember">
        <Empty
          title="No dates yet"
          text="Add birthdays, anniversaries or anything else that comes round every year."
          action={{ label: 'Add a date', onPress: add }}
        />
      </TaskScreen>
    );
  }

  const groups = [
    { label: 'Coming up', items: dates.filter((d) => d.daysAway <= SOON) },
    { label: 'Later', items: dates.filter((d) => d.daysAway > SOON) },
  ];

  return (
    <TaskScreen room="household" title="Days to remember">
      {remind && dates.some((d) => d.notices > 0) && (
        <BlockedNotice status={status} onChange={refresh} />
      )}
      {groups.map(({ label, items }) =>
        items.length === 0 ? null : (
          <Fragment key={label}>
            <GroupTitle label={label} />
            {items.map((date) => (
              <DateTile
                key={date.id}
                date={date}
                number={date.contactId ? numbers.get(date.contactId) : undefined}
              />
            ))}
          </Fragment>
        ),
      )}
      <Button label="Add a date" main onPress={add} />
    </TaskScreen>
  );
}
