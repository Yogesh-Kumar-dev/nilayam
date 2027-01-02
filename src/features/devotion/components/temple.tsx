import Svg, { Path } from 'react-native-svg';

import { colors, rooms } from '@/shared/theme/colors';

const WALL = 'M10 62h60v34H10Z';
const TIERS = 'M30 12h20l4 15H26ZM23 27h34l5 17H18ZM15 44h50l5 18H10Z';
const DOOR = 'M31 96V80a9 9 0 0 1 18 0v16Z';

/** A temple, with light in its door once there is a round today. */
export function Temple({ on, size = 44 }: { on: boolean; size?: number }) {
  const stroke = on ? colors.foreground : colors.off;
  const line = { stroke, strokeWidth: 3, strokeLinejoin: 'round' } as const;
  return (
    <Svg aria-hidden width={size} height={size * 1.25} viewBox="0 0 80 100">
      <Path d="M40 12V3" stroke={stroke} strokeWidth={3} strokeLinecap="round" />
      <Path d={TIERS} fill={on ? rooms.devotion.accent : colors.background} {...line} />
      <Path d={WALL} fill={on ? rooms.devotion.tint : colors.background} {...line} />
      <Path d={DOOR} fill={on ? colors.lit : colors.background} {...line} />
    </Svg>
  );
}
