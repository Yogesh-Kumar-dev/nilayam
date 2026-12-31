import Svg, { Path } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';

import { iconPaths as paths } from './icon-paths';

export type IconName = keyof typeof paths;
type Props = { name: IconName; size?: number; color?: string; strong?: boolean };

export function Icon({ name, size = 24, color = colors.foreground, strong }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={paths[name]}
        stroke={color}
        strokeWidth={strong ? 3 : 2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
