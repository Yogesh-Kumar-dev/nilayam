import Svg, { Path } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';

const paths = {
  back: 'M15 18l-6-6 6-6',
  forward: 'M9 6l6 6-6 6',
  close: 'M18 6 6 18M6 6l12 12',
  heart: 'M12 20.5 4.2 12.8a5 5 0 0 1 7.1-7.1l.7.7.7-.7a5 5 0 0 1 7.1 7.1Z',
};

type Props = { name: keyof typeof paths; size?: number; color?: string };

export function Icon({ name, size = 22, color = colors.foreground }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={paths[name]}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
