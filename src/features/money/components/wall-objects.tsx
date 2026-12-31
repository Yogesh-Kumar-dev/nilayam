import { Circle, Ellipse, G, Path } from 'react-native-svg';

import { colors, rooms } from '@/shared/theme/colors';

const outline = {
  stroke: colors.foreground,
  strokeWidth: 3,
  strokeLinejoin: 'round',
} as const;

/** Coins in three piles. */
export const MonthObject = () => (
  <G {...outline}>
    {[
      [155, 2],
      [195, 5],
      [235, 3],
    ].map(([x, coins]) => (
      <G key={x}>
        {Array.from({ length: coins }, (_, i) => (
          <Path
            key={i}
            d={`M${x - 17} ${155 - i * 9}v-9h34v9a17 7 0 0 1-34 0Z`}
            fill={colors.lit}
          />
        ))}
        <Ellipse cx={x} cy={146 - (coins - 1) * 9} rx={17} ry={7} fill={rooms.meals.walls[2]} />
      </G>
    ))}
  </G>
);

/** A shop's receipt. */
export const ExpensesObject = () => (
  <G {...outline} strokeLinecap="round">
    <Path d="M168 94h54v70l-9-6-9 6-9-6-9 6-9-6-9 6Z" fill={colors.background} />
    <Path d="M179 108h32M179 120h32M179 132h14M203 132h8" strokeWidth={4} />
  </G>
);

/** A bottle of milk and the wifi. */
export const RegularsObject = () => (
  <G {...outline} strokeLinecap="round">
    <Path
      d="M173 98h16v11l7 12v36a6 6 0 0 1-6 6h-18a6 6 0 0 1-6-6v-36l7-12Z"
      fill={colors.background}
    />
    <Path d="M166 132h30" />
    <Path
      d="M208 118a22 22 0 0 1 32 0M214 127a13 13 0 0 1 20 0M220 136a5 5 0 0 1 8 0"
      fill="none"
      strokeWidth={5}
    />
    <Circle cx={224} cy={147} r={4} fill={colors.foreground} stroke="none" />
  </G>
);
