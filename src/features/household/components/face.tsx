import { View } from 'react-native';

import { IconDoor } from '@/shared/ui/icon-door';
import { Text } from '@/shared/ui/text';

import type { Contact } from '../contacts';
import { faceOf } from '../roles';

type Props = { contact: Pick<Contact, 'group' | 'name' | 'role'>; size?: number };

/** A doorway with what they do, or their first letter. */
export function Face({ contact, size = 46 }: Props) {
  const face = faceOf(contact);
  if ('icon' in face) return <IconDoor icon={face.icon} color={face.color} size={size} />;
  return (
    <View
      aria-hidden
      className="items-center justify-center rounded-b-lg"
      style={{
        width: size,
        height: size * 1.17,
        backgroundColor: face.color,
        borderTopLeftRadius: size / 2,
        borderTopRightRadius: size / 2,
      }}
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
