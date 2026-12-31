import Svg, { Path } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';

const MOST = 108;
const VIEW = 360;

/** A bead for each count, or for each share of them when there are more than 108. */
export function Beads({ size, done, goal }: { size: number; done: number; goal: number }) {
  const count = Math.min(goal, MOST);
  const lit = Math.round((Math.min(done, goal) / goal) * count);
  const r = Math.min(14, (Math.PI * 160) / count - 0.6);
  const around = VIEW / 2 - r - 2;
  const bead = (i: number) => {
    const angle = (2 * Math.PI * i) / count;
    const x = VIEW / 2 + around * Math.sin(angle);
    const y = VIEW / 2 - around * Math.cos(angle);
    return `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  };
  const all = Array.from({ length: count }, (_, i) => bead(i));
  return (
    <Svg aria-hidden width={size} height={size} viewBox={`0 0 ${VIEW} ${VIEW}`}>
      <Path
        d={all.slice(lit).join('')}
        fill={colors.background}
        stroke={colors.off}
        strokeWidth={1.5}
      />
      <Path
        d={all.slice(0, lit).join('')}
        fill={colors.lit}
        stroke={colors.foreground}
        strokeWidth={1.5}
      />
    </Svg>
  );
}
