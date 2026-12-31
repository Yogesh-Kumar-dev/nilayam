import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';

type Props = { icon: string; color: string; size?: number };

/** A small doorway with a drawing in it. `icon` is a path on a 24 by 24 grid. */
export const IconDoor = ({ icon, color, size = 46 }: Props) => (
  <View
    aria-hidden
    className="items-center justify-center rounded-b-lg"
    style={{
      width: size,
      height: size * 1.17,
      backgroundColor: color,
      borderTopLeftRadius: size / 2,
      borderTopRightRadius: size / 2,
    }}
  >
    <Svg width={size * 0.54} height={size * 0.54} viewBox="0 0 24 24">
      <Path
        d={icon}
        fill="none"
        stroke={colors.foreground}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  </View>
);
