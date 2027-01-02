import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';

const PILL = '#F0958E';
const ROW = 5;
const MOST = 30;

/** How full a bottle is, seen through its side. Decorative: the words beside it say the same. */
export function Bottle({
  share,
  height,
  cap,
  pills,
}: {
  share: number | null;
  height: number;
  cap: string;
  pills?: boolean;
}) {
  const full = Math.min(1, Math.max(0, share ?? 0));
  const top = 183 - full * 128;
  const count = full === 0 ? 0 : Math.max(1, Math.round(full * MOST));
  return (
    <Svg aria-hidden width={(height * 150) / 196} height={height} viewBox="0 0 150 196">
      <Path
        d="M14 62Q14 38 38 38H112Q136 38 136 62V172Q136 190 118 190H32Q14 190 14 172Z"
        fill={colors.background}
      />
      {!pills && full > 0 && (
        <Path d={`M20 ${top}H130V170Q130 184 116 184H34Q20 184 20 170Z`} fill={PILL} />
      )}
      {pills &&
        Array.from({ length: count }, (_, i) => {
          const row = Math.floor(i / ROW);
          return (
            <Circle
              key={i}
              cx={31 + (i % ROW) * 21 + (row % 2) * 4}
              cy={175 - row * 20}
              r={9.5}
              fill={PILL}
              stroke={colors.foreground}
              strokeWidth={2.5}
            />
          );
        })}
      {share === null && (
        <SvgText
          x={75}
          y={138}
          textAnchor="middle"
          fontSize={64}
          fontWeight="700"
          fill={colors.foreground}
        >
          #
        </SvgText>
      )}
      <Path
        d="M14 62Q14 38 38 38H112Q136 38 136 62V172Q136 190 118 190H32Q14 190 14 172Z"
        fill="none"
        stroke={colors.foreground}
        strokeWidth={height < 80 ? 9 : 4}
      />
      <Path
        d="M31 8H119V38H31Z"
        fill={cap}
        stroke={colors.foreground}
        strokeWidth={height < 80 ? 9 : 4}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
