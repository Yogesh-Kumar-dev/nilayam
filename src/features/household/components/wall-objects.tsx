import { Circle, G, parse, Path, Rect } from 'react-native-svg';

import { useQuery } from '@/shared/db/use-query';
import { colors } from '@/shared/theme/colors';

import { pictureOf } from '../catalogue';
import { box } from '../pictures';
import { getThings } from '../things';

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

/** A bucket and a broom. */
export const ChoresObject = () => (
  <G stroke={colors.foreground} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M172 92 193 130" strokeWidth={6} />
    <Path d="M186 126 203 119 221 158 183 164Z" fill={colors.lit} />
    <Path d="M193 143 197 161M202 139 209 159" />
    <Path d="M133 128h40l-5 36h-30Z" fill={colors.background} />
    <Path d="M137 128c0-22 32-22 32 0" fill="none" />
  </G>
);

/** A shelf with whatever they own, or a box to begin with. */
export function ThingsObject() {
  const things = useQuery((d) => getThings(d).slice(0, 2));
  const shown = things.length > 0 ? things.map(pictureOf) : [box('')];
  const width = 74;
  return (
    <G>
      {shown.map((xml, i) => (
        <G key={i} x={195 - (shown.length * width) / 2 + i * width} y={92} scale={0.74}>
          {parse(`<svg>${xml}</svg>`)?.children}
        </G>
      ))}
      <Rect x={122} y={143} width={146} height={8} rx={3} fill={colors.foreground} />
    </G>
  );
}

/** An address book with a map pin on it. */
export const ContactsObject = () => (
  <G stroke={colors.foreground} strokeWidth={3} strokeLinejoin="round">
    <Path d="M158 96h58a8 8 0 0 1 8 8v52a8 8 0 0 1-8 8h-58Z" fill={colors.background} />
    <Path d="M158 96h11v68h-11Z" fill="#E0685F" />
    <Path d="M224 108h7v11h-7M224 126h7v11h-7M224 144h7v11h-7" fill={colors.lit} />
    <Path d="M197 149c9-10 14-16 14-23a14 14 0 0 0-28 0c0 7 5 13 14 23Z" fill="#7FB6E6" />
    <Circle cx={197} cy={126} r={4.5} fill={colors.background} />
  </G>
);
