import { Circle, G, Path, Rect } from 'react-native-svg';

import { colors, rooms } from '@/shared/theme/colors';

const BARS = [28, 36, 46, 42, 31, 34, 25];

/** A framed chart of the week. */
export const ScreenTimeObject = () => (
  <G>
    <Rect x={138} y={96} width={114} height={64} rx={8} fill={colors.background} />
    {BARS.map((height, i) => (
      <Path
        key={i}
        d={`M${146 + i * 14.3} 152v-${height - 5.5}a5.5 5.5 0 0 1 11 0v${height - 5.5}Z`}
        fill={i === BARS.length - 1 ? colors.foreground : rooms.digital.accent}
      />
    ))}
  </G>
);

export const LimitsObject = () => (
  <G>
    <Path
      d="M172 96h46M172 160h46"
      stroke={colors.foreground}
      strokeWidth={7}
      strokeLinecap="round"
    />
    <Path
      d="M178 99h34c0 17-13 21-13 29s13 12 13 29h-34c0-17 13-21 13-29s-13-12-13-29Z"
      fill={colors.background}
    />
    <Path
      d="M183 157c0-9 8-13 12-17 4 4 12 8 12 17ZM187 113h16c-2 4-6 6-8 9-2-3-6-5-8-9Z"
      fill={colors.lit}
    />
  </G>
);

/** A safe with a wheel. */
export const PasswordsObject = () => (
  <G stroke={colors.foreground} strokeWidth={3} strokeLinecap="round">
    <Path d="M171 156v7M219 156v7" strokeWidth={5} />
    <Rect x={160} y={94} width={70} height={62} rx={9} fill={colors.background} />
    <Path d="M191 106v38M174.5 115.5l33 19M174.5 134.5l33-19M219 114v22" strokeWidth={4} />
    <Circle cx={191} cy={125} r={12} fill={colors.lit} />
  </G>
);
