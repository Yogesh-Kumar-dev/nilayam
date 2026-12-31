import { router } from 'expo-router';
import { Fragment, useState } from 'react';

import { FamilyRow } from '@/features/family/components/family-row';
import { useQuery } from '@/shared/db/use-query';
import { dial } from '@/shared/lib/open';
import { rooms } from '@/shared/theme/colors';
import { RoomContext } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/empty';
import { Field } from '@/shared/ui/form';
import { Text } from '@/shared/ui/text';
import { GroupTitle, Lines, LinkRow, Tile } from '@/shared/ui/tile';

import { ContactRow } from '../components/contact-row';
import { DateTile } from '../components/date-tile';
import { CONTACT_GROUPS, EMERGENCY, groupLabels } from '../constants';
import { getContacts } from '../contacts';
import { getUpcoming } from '../dates';

/** From here on, finding one by eye takes too long. */
const MANY = 8;
const FEW_DAYS = 3;
const add = () => router.push('/edit-contact');

export function PeopleTab({ today }: { today: string }) {
  const { everyone, days } = useQuery((d) => ({
    everyone: getContacts(d),
    days: getUpcoming(d, today),
  }));
  const contacts = everyone.filter((c) => c.family === null);
  const [search, setSearch] = useState('');
  const wanted = search.trim().toLowerCase();
  const found = contacts.filter((c) => `${c.name}\n${c.role}`.toLowerCase().includes(wanted));

  return (
    <RoomContext value={rooms.people}>
      <Tile color={rooms.people.accent}>
        <Lines title="Emergency" lines={[`${EMERGENCY}, for police, fire or ambulance`]} />
        <Button
          label="Call"
          accessibilityLabel={`Call ${EMERGENCY}`}
          size="small"
          main
          onPress={() => dial(EMERGENCY)}
        />
      </Tile>
      <FamilyRow />
      <GroupTitle label="Days to remember" />
      {days.slice(0, FEW_DAYS).map((date) => (
        <DateTile
          key={date.id}
          date={date}
          number={everyone.find((c) => c.id === date.contactId)?.phones[0]?.number}
        />
      ))}
      {days.length > 0 ? (
        <LinkRow
          label="All the days"
          detail={days.length > FEW_DAYS ? `${days.length - FEW_DAYS} more` : undefined}
          onPress={() => router.push('/days')}
        />
      ) : (
        <LinkRow
          label="Add a birthday or an anniversary"
          onPress={() => router.push('/special-date')}
        />
      )}
      {contacts.length === 0 ? (
        <Empty
          title="Only the ones you need"
          text="Keep the few people and places your home depends on, such as a doctor or a plumber."
          action={{ label: 'Add someone', onPress: add }}
        />
      ) : (
        <>
          {contacts.length >= MANY && (
            <Field
              label="Find someone"
              value={search}
              onChange={setSearch}
              placeholder="A name or what they do"
              exact
            />
          )}
          {found.length === 0 && (
            <Text className="py-4 text-center text-body text-muted">Nobody with that name.</Text>
          )}
          {CONTACT_GROUPS.map((group) => {
            const items = found.filter((c) => c.group === group);
            return items.length === 0 ? null : (
              <Fragment key={group}>
                <GroupTitle label={groupLabels[group]} />
                {items.map((c) => (
                  <ContactRow key={c.id} contact={c} />
                ))}
              </Fragment>
            );
          })}
          <Button label="Add someone" main onPress={add} />
        </>
      )}
    </RoomContext>
  );
}
