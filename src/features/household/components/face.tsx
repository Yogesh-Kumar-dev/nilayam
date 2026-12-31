import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';
import { Text } from '@/shared/ui/text';

import type { Contact } from '../contacts';
import { faceOf } from '../roles';

type Props = { contact: Pick<Contact, 'group' | 'name' | 'role'>; size?: number };

/** A doorway with what they do, or their first letter. */
export function Face({ contact, size = 46 }: Props) {
  const face = faceOf(contact);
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
      {'icon' in face ? (
        <Svg width={size * 0.54} height={size * 0.54} viewBox="0 0 24 24">
          <Path
            d={face.icon}
            fill="none"
            stroke={colors.foreground}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      ) : (
        <Text
          maxFontSizeMultiplier={1}
          className="font-display text-foreground"
          style={{ fontSize: size * 0.44, lineHeight: size * 0.56 }}
        >
          {face.letter}
        </Text>
      )}
    </View>
  );
}
