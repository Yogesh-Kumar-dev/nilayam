import { router } from 'expo-router';

import { BlockedNotice } from '@/features/reminders/components/blocked-notice';
import { getReminderSettings } from '@/features/reminders/settings';
import { useQuery } from '@/shared/db/use-query';
import { useNotificationStatus } from '@/shared/notifications/use-status';
import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/empty';

import { kindLabels } from '../catalogue';
import { Alcove, Columns } from '../components/alcove';
import { describeDue, getCards, isSoon } from '../things';

const add = () => router.push('/choose-thing');

export function ThingsTab({ today }: { today: string }) {
  const { status, refresh } = useNotificationStatus();
  const { cards, remind } = useQuery((d) => ({
    cards: getCards(d, today),
    remind: getReminderSettings(d).dates,
  }));

  if (cards.length === 0) {
    return (
      <Empty
        title="Nothing here yet"
        text="Add anything you own and want to look after. We’ll remind you before a warranty ends or a service is due."
        action={{ label: 'Add a thing', onPress: add }}
      />
    );
  }
  return (
    <>
      {remind && cards.some((c) => c.next) && <BlockedNotice status={status} onChange={refresh} />}
      <Columns count={2}>
        {cards.map((card) => (
          <Alcove
            key={card.id}
            thing={card}
            line={
              card.next
                ? describeDue(card.next, today)
                : card.home
                  ? `In ${card.home}`
                  : card.kind === 'other'
                    ? undefined
                    : kindLabels[card.kind].one
            }
            alert={card.next && isSoon(card.next, today)}
            onPress={() => router.push({ pathname: '/thing', params: { id: String(card.id) } })}
          />
        ))}
      </Columns>
      <Button label="Add a thing" main onPress={add} className="mt-2" />
    </>
  );
}
