import { Image, View } from 'react-native';

import { toImage } from '@/shared/papers/types';
import { IconDoor } from '@/shared/ui/icon-door';
import { Lamp } from '@/shared/ui/lamp';
import { Text } from '@/shared/ui/text';

import type { Contact } from '../contacts';
import { faceOf } from '../roles';

type Props = {
  contact: Pick<Contact, 'group' | 'name' | 'role'> & Partial<Pick<Contact, 'photo' | 'passed'>>;
  size?: number;
};
const CREAM = '#FFF6E3';

/** A doorway with their photo, what they do, or their first letter. */
export function Face({ contact, size = 46 }: Props) {
  const face = faceOf(contact);
  const door = {
    width: size,
    height: size * 1.17,
    borderTopLeftRadius: size / 2,
    borderTopRightRadius: size / 2,
  };
  if (contact.photo) {
    return (
      <Image
        aria-hidden
        source={toImage(contact.photo)}
        resizeMode="cover"
        style={{ ...door, borderBottomLeftRadius: 8, borderBottomRightRadius: 8 }}
      />
    );
  }
  if (contact.passed) {
    return (
      <View
        aria-hidden
        className="items-center justify-center rounded-b-lg"
        style={{ ...door, backgroundColor: CREAM }}
      >
        <Lamp on size={size * 0.66} />
      </View>
    );
  }
  if ('icon' in face) return <IconDoor icon={face.icon} color={face.color} size={size} />;
  return (
    <View
      aria-hidden
      className="items-center justify-center rounded-b-lg"
      style={{ ...door, backgroundColor: face.color }}
    >
      <Text
        maxFontSizeMultiplier={1}
        className="font-display text-foreground"
        style={{ fontSize: size * 0.44, lineHeight: size * 0.56 }}
      >
        {face.letter}
      </Text>
    </View>
  );
}
