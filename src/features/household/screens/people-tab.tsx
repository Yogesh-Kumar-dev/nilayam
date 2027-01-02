import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { View } from 'react-native';

import { useQuery } from '@/shared/db/use-query';
import { rooms } from '@/shared/theme/colors';
import { RoomContext } from '@/shared/theme/room';
import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/empty';
import { SearchField } from '@/shared/ui/search-field';
import { Text } from '@/shared/ui/text';
import { GroupTitle, LinkRow } from '@/shared/ui/tile';

import { AddressBook, sectionRooms, type Section } from '../components/address-book';
import { ContactRow } from '../components/contact-row';
import { DatesList } from '../components/dates-list';
import { CONTACT_GROUPS, groupLabels } from '../constants';
import { getContacts, type Contact } from '../contacts';

/** From here on, finding one by eye takes too long. */
const MANY = 8;
const titles: Record<Section, string> = {
  Contacts: 'Contacts',
  Places: 'Places',
  Days: 'Days to remember',
};
const addContact = () => router.push('/edit-contact');
const addPlace = () => router.push({ pathname: '/edit-contact', params: { place: '1' } });

/** An address book. The family has its own house, from the hall. */
export function PeopleTab({ today }: { today: string }) {
  const [section, setSection] = useState<Section>('Contacts');
  const contacts = useQuery(getContacts).filter((c) => c.family === null);
  return (
    <RoomContext value={rooms.people}>
      <AddressBook value={section} onChange={setSection}>
        <Text
          accessibilityRole="header"
          className="px-1 font-display text-heading text-foreground"
        >
          {titles[section]}
        </Text>
        <RoomContext value={sectionRooms[section]}>
          {section === 'Days' ? (
            <DatesList today={today} />
          ) : section === 'Places' ? (
            <List
              key="places"
              items={contacts.filter((c) => c.group === 'places')}
              add={{ label: 'Add a place', onPress: addPlace }}
              empty={{
                title: 'Where you go',
                text: 'Keep the places your home needs, such as a temple, a school or a hospital.',
              }}
            />
          ) : (
            <List
              key="contacts"
              items={contacts.filter((c) => c.group !== 'places')}
              add={{ label: 'Add a contact', onPress: addContact }}
              empty={{
                title: 'Only the ones you need',
                text: 'Keep the few people your home depends on, such as a doctor or a plumber.',
              }}
            />
          )}
        </RoomContext>
      </AddressBook>
      <LinkRow label="Family is in the hall" onPress={() => router.push('/family')} />
    </RoomContext>
  );
}

type ListProps = {
  items: Contact[];
  add: { label: string; onPress: () => void };
  empty: { title: string; text: string };
};

function List({ items, add, empty }: ListProps) {
  const [search, setSearch] = useState('');
  if (items.length === 0) return <Empty {...empty} action={add} />;
  const many = items.length >= MANY;
  const wanted = many ? search.trim().toLowerCase() : '';
  const found = items.filter((c) => `${c.name}\n${c.role}`.toLowerCase().includes(wanted));
  const groups = CONTACT_GROUPS.map((group) => ({
    group,
    members: found.filter((c) => c.group === group),
  })).filter((g) => g.members.length > 0);
  return (
    <>
      {many && <SearchField label="Name or what they do" value={search} onChange={setSearch} />}
      {found.length === 0 && (
        <Text className="py-4 text-center text-body text-muted">Nothing with that name.</Text>
      )}
      {groups.map(({ group, members }) => (
        <Fragment key={group}>
          {many && groups.length > 1 && <GroupTitle label={groupLabels[group]} />}
          {members.map((c) => (
            <ContactRow key={c.id} contact={c} />
          ))}
        </Fragment>
      ))}
      <View className="grow" />
      <Button label={add.label} main onPress={add.onPress} />
    </>
  );
}
