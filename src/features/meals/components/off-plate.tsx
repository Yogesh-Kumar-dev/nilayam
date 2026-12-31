import Svg, { Circle, Path } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';

/** A covered dish, for a meal nobody is cooking. Quieter than a plate of food. */
export const OffPlate = ({ size, onWall }: { size: number; onWall?: boolean }) => {
  const line = onWall ? colors.foreground : colors.off;
  return (
    <Svg aria-hidden width={size} height={size} viewBox="0 0 54 54">
      <Circle cx={27} cy={27} r={26} fill={onWall ? colors.glass : colors.background} />
      <Path
        d="M12 35a15 15 0 0 1 30 0ZM8.5 35h37M27 20v-3"
        fill="none"
        stroke={line}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={27} cy={15.5} r={2} fill={line} />
    </Svg>
  );
};
