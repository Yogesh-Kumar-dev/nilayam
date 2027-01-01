import Svg, { Circle, G, Path } from 'react-native-svg';

import { colors, rooms } from '@/shared/theme/colors';

const LEAVES = Array.from({ length: 11 }, (_, i) => {
  // The string hangs lower in the middle.
  const y = 60 + 12 * (1 - ((i - 5) / 5) ** 2);
  return `M${60 + i * 27} ${y}c7 7 7 16 0 23c-7-7-7-16 0-23Z`;
});
const line = { stroke: colors.foreground, strokeWidth: 5, strokeLinejoin: 'round' } as const;

/** Open, with mango leaves above it and a lamp on each side. */
export const FrontDoor = ({ width }: { width: number }) => (
  <Svg aria-hidden width={width} height={(width * 375) / 390} viewBox="0 45 390 375">
    <Path d="M95 380V200a100 100 0 0 1 200 0v180Z" fill={colors.lamplight} {...line} />
    <Path d="M95 380V200a100 100 0 0 1 48-85V414Z" fill={rooms.health.accent} {...line} />
    <Path d="M295 380V200a100 100 0 0 0-48-85V414Z" fill={rooms.health.accent} {...line} />
    <Circle cx={131} cy={275} r={5} fill={colors.foreground} />
    <Circle cx={259} cy={275} r={5} fill={colors.foreground} />
    {LEAVES.map((d, i) => (
      <Path key={d} d={d} fill={i % 2 ? '#F59A2B' : '#4E8F3A'} />
    ))}
    <Path
      d="M45 56Q195 88 345 56"
      fill="none"
      stroke="#8A5A12"
      strokeWidth={4}
      strokeLinecap="round"
    />
    {[48, 342].map((x) => (
      <G key={x}>
        <Path d={`M${x} 300c10 12 9 23 0 25c-9-2-10-13 0-25Z`} fill="#F28A1E" />
        <Path d={`M${x - 20} 327h40c-2 15-9 20-20 20s-18-5-20-20Z`} fill="#B5651D" />
      </G>
    ))}
  </Svg>
);
