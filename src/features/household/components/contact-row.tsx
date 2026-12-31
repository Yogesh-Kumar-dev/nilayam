import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { dial, openMap } from '@/shared/lib/open';
import { IconButton } from '@/shared/ui/icon-button';
import { Lines, Tile } from '@/shared/ui/tile';

import type { Contact } from '../contacts';
import { Face } from './face';

/** Someone to call or somewhere to go, without opening them first. */
export function ContactRow({ contact }: { contact: Contact }) {
  const { id, name, role, phones, address, mapLink } = contact;
  const line = role || address || phones[0]?.number;
  return (
    <Tile className="flex-row items-center gap-1.5 p-2.5">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={line ? `${name}, ${line}` : name}
        onPress={() => router.push({ pathname: '/contact', params: { id: String(id) } })}
        className="flex-1 flex-row items-center gap-3 active:opacity-60"
      >
        <Face contact={contact} />
        <Lines title={name} lines={[line]} />
      </Pressable>
      {(address !== '' || mapLink) && (
        <IconButton icon="pin" label={`Open ${name} in Maps`} onPress={() => openMap(contact)} />
      )}
      {phones.length > 0 && (
        <IconButton icon="call" label={`Call ${name}`} onPress={() => dial(phones[0].number)} />
      )}
    </Tile>
  );
}
