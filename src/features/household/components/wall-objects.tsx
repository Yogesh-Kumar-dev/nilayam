import { Circle, G, parse, Path, Rect } from 'react-native-svg';

import { useQuery } from '@/shared/db/use-query';
import { colors } from '@/shared/theme/colors';

import { pictureOf } from '../catalogue';
import { box } from '../pictures';
import { getThings } from '../things';

/** A brass lamp in a niche. It belongs to no one faith. */
export const DevotionObject = () => (
  <G stroke={colors.foreground} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round">
    <Path d="M160 166v-42a35 35 0 0 1 70 0v42Z" fill="#FFF6E3" />
    <Path d="M195 103c5 6 7.5 10 7.5 14a7.5 7.5 0 0 1-15 0c0-4 2.5-8 7.5-14Z" fill={colors.lit} />
    <Path d="M173 129h44c-2 9-10 14-22 14s-20-5-22-14Z" fill="#E8B52E" />
    <Path d="M195 143v13M180 160c0-4 6-5 15-5s15 1 15 5Z" fill="#E8B52E" />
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
