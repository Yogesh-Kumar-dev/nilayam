import { G, Path, Rect } from 'react-native-svg';

import { useQuery } from '@/shared/db/use-query';
import { colors } from '@/shared/theme/colors';

import { getWaterSettings } from '../settings';
import { countGlasses } from '../water';

/** A calendar page with a heart. */
export const DatesObject = () => (
  <G>
    <Rect x={163} y={96} width={64} height={66} rx={8} fill={colors.background} />
    <Path d="M163 114v-10a8 8 0 0 1 8-8h48a8 8 0 0 1 8 8v10Z" fill={colors.foreground} />
    <Path
      d="M195 152 183.5 140.5a7 7 0 0 1 11.5-8 7 7 0 0 1 11.5 8Z"
      fill="#E0685F"
    />
  </G>
);

/** Three glasses that fill up on the way to the day's goal. */
export function WaterObject({ today }: { today: string }) {
  const full = useQuery((d) => Math.min(1, countGlasses(d, today) / getWaterSettings(d).goal));
  return (
    <G>
      {[134, 180, 226].map((x, i) => {
        const level = Math.min(1, Math.max(0, full * 3 - i));
        // The glass narrows by 4 on each side over its 44 height.
        const high = 36 * level;
        const inset = 4 - (high * 4) / 44;
        return (
          <G key={x}>
            <Path d={`M${x} 106h30l-4 44h-22Z`} fill={colors.background} />
            {level > 0 && (
              <Path
                d={`M${x + 1.5 + inset} ${150 - high}h${27 - inset * 2}L${x + 26} 150h-22Z`}
                fill="#6FB3E0"
              />
            )}
          </G>
        );
      })}
      <Rect x={122} y={150} width={146} height={8} rx={3} fill={colors.foreground} />
    </G>
  );
}
