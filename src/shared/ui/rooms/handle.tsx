import Svg, { Path } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';

/** A door handle, for a door seen from the front. The lever points at the hinge. */
export const Handle = ({ width, flip }: { width: number; flip?: boolean }) => (
  <Svg
    width={width}
    height={(width * 18) / 14}
    viewBox="0 0 14 18"
    fill="none"
    style={flip && { transform: [{ scaleX: -1 }] }}
  >
    <Path d="M10.5 3v12" stroke={colors.foreground} strokeWidth={5} strokeLinecap="round" />
    <Path d="M10.5 8 2.5 9.5" stroke={colors.foreground} strokeWidth={3.5} strokeLinecap="round" />
  </Svg>
);
