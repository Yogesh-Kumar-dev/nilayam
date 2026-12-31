import { router } from 'expo-router';
import { View } from 'react-native';

import { Act } from '@/features/household/components/act';
import type { Phone } from '@/features/household/contacts';
import { openLink, openWhatsapp } from '@/shared/lib/open';
import { Icon } from '@/shared/ui/icon';
import { Lines, LinkRow, Tile } from '@/shared/ui/tile';

import { linkOf, shownAs, sites, type Social } from '../socials';
import { Heading } from './heading';

/** Opens the chat with the first number that has one. */
export function ChatAct({ phones }: { phones: readonly Phone[] }) {
  const phone = phones.find((p) => p.whatsapp);
  return phone ? (
    <Act icon="chat" label="WhatsApp" onPress={() => openWhatsapp(phone.number)} />
  ) : null;
}

type Props = { id: number; socials: readonly Social[]; them?: string };

/** Where to find someone online. Each one opens their page, and nothing more. */
export function Socials({ id, socials, them = 'them' }: Props) {
  const change = () => router.push({ pathname: '/reach', params: { id: String(id) } });
  if (socials.length === 0) {
    return (
      <LinkRow label={`Find ${them} on`} detail="WhatsApp, Instagram and others" onPress={change} />
    );
  }
  return (
    <>
      <Heading label={`Find ${them} on`} action="Change" onPress={change} />
      {socials.map((s, i) => {
        const link = linkOf(s);
        const { label, icon } = sites[s.site];
        return (
          <Tile
            key={i}
            accessibilityLabel={`${label}, ${shownAs(s)}`}
            onPress={link ? () => openLink(link) : undefined}
            className="flex-row items-center gap-3 py-2 pl-2.5 pr-3.5"
          >
            <View className="h-12 w-11 items-center justify-center rounded-b-lg rounded-t-[22px] bg-background">
              <Icon name={icon} />
            </View>
            <Lines
              title={s.site === 'other' ? shownAs(s) : label}
              lines={[s.site === 'other' ? null : shownAs(s)]}
            />
            {link && <Icon name="forward" size={18} />}
          </Tile>
        );
      })}
    </>
  );
}
