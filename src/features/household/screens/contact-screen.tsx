import { Redirect, router } from 'expo-router';
import { View } from 'react-native';

import { ChatAct, Socials } from '@/features/family/components/socials';
import { getSocials } from '@/features/family/socials';
import { useQuery } from '@/shared/db/use-query';
import { dial, openMap, send } from '@/shared/lib/open';
import { useToday } from '@/shared/lib/use-today';
import { Button } from '@/shared/ui/button';
import { CopyTile } from '@/shared/ui/copy-tile';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { GroupTitle, LinkRow, Row, Tile } from '@/shared/ui/tile';

import { Act } from '../components/act';
import { DateTile } from '../components/date-tile';
import { Face } from '../components/face';
import { groupLabels } from '../constants';
import { getContact, getLinks, toMessage } from '../contacts';
import { getUpcoming } from '../dates';

export function ContactScreen({ id = 0 }: { id?: number }) {
  const today = useToday();
  const { contact, links, socials, days } = useQuery((d) => ({
    contact: getContact(d, id),
    links: getLinks(d, id),
    socials: getSocials(d, id),
    days: getUpcoming(d, today).filter((date) => date.contactId === id),
  }));
  if (!contact) return <Redirect href={{ pathname: '/household', params: { tab: 'people' } }} />;

  if (contact.family) {
    return <Redirect href={{ pathname: '/person', params: { id: String(id) } }} />;
  }

  const { name, role, group, phones, address, mapLink, note } = contact;
  const place = group === 'places';
  const hasPlace = address !== '' || mapLink !== null;
  return (
    <TaskScreen
      room="people"
      title={groupLabels[group]}
      action={{
        label: 'Change',
        onPress: () => router.push({ pathname: '/edit-contact', params: { id: String(id) } }),
      }}
      wall={
        <View className="flex-row items-center gap-4 px-5 pb-[18px] pt-1">
          <Face contact={contact} size={72} />
          <View className="flex-1">
            <Text accessibilityRole="header" className="font-display text-name text-foreground">
              {name}
            </Text>
            {role !== '' && <Text className="text-body text-foreground">{role}</Text>}
          </View>
        </View>
      }
    >
      <View className="flex-row gap-2">
        {phones.length > 0 && (
          <Act icon="call" label="Call" main={!place} onPress={() => dial(phones[0].number)} />
        )}
        <ChatAct phones={phones} />
        {hasPlace && <Act icon="pin" label="Maps" onPress={() => openMap(contact)} />}
        {(hasPlace || phones.length > 0) && (
          <Act
            icon="send"
            label={place ? 'Send address' : 'Send'}
            main={place}
            onPress={() => send(toMessage(contact))}
          />
        )}
      </View>
      {!place && <Socials id={id} socials={socials} />}
      {(days.length > 0 || group === 'people') && <GroupTitle label="Days to remember" />}
      {days.map((date) => (
        <DateTile key={date.id} date={date} own />
      ))}
      {group === 'people' && (
        <Button
          label="Add a day"
          onPress={() =>
            router.push({ pathname: '/special-date', params: { contact: String(id) } })
          }
        />
      )}
      {phones.length > 1 && (
        <Text className="px-1 text-sub text-muted">Call uses the first number.</Text>
      )}
      {phones.map((p, i) => (
        <CopyTile key={i} label={p.label} value={p.number} />
      ))}
      {address !== '' && <CopyTile label="Address" value={address} />}
      {note !== '' && (
        <Tile className="rounded-2xl px-3.5 py-2.5">
          <Text className="text-meta text-muted">{place ? 'How to find it' : 'Note'}</Text>
          <Text className="text-title text-foreground">{note}</Text>
        </Tile>
      )}
      {group === 'people' && (
        <LinkRow
          label="Are they family?"
          detail="Add them to the house"
          onPress={() => router.push({ pathname: '/edit-person', params: { contact: String(id) } })}
        />
      )}
      {links.things.length + links.issues.length > 0 && <GroupTitle label="Linked to" />}
      {links.things.map((t) => (
        <Row
          key={`thing:${t.id}`}
          title={t.name}
          lines={['One of your things']}
          onPress={() => router.push({ pathname: '/thing', params: { id: String(t.id) } })}
        />
      ))}
      {links.issues.map((i) => (
        <Row
          key={`issue:${i.id}`}
          title={i.name}
          lines={['A health issue']}
          onPress={() => router.push({ pathname: '/issue', params: { id: String(i.id) } })}
        />
      ))}
    </TaskScreen>
  );
}
