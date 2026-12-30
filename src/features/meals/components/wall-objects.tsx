import { Circle, G, Path, Rect } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';

const SHELF = 'M125 150h140a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H125a3 3 0 0 1-3-3v-2a3 3 0 0 1 3-3Z';

/** A calendar with today's window lit. */
export const WeekObject = ({ weekday }: { weekday: number }) => (
  <G>
    <Rect x={133} y={98} width={124} height={56} rx={8} fill={colors.background} />
    <Path d="M133 113v-7a8 8 0 0 1 8-8h108a8 8 0 0 1 8 8v7Z" fill={colors.foreground} />
    {Array.from({ length: 7 }, (_, i) => (
      <Path
        key={i}
        d={`M${140 + i * 16} 146v-15a7 7 0 0 1 14 0v15Z`}
        fill={i === weekday ? colors.lit : '#EAE6EF'}
      />
    ))}
  </G>
);

export const DishesObject = () => (
  <G>
    {[
      [149, '#C9631E'],
      [195, '#5B8C2F'],
      [241, '#E8B52E'],
    ].map(([x, food]) => (
      <G key={x}>
        <Circle cx={x} cy={130} r={20} fill={colors.background} />
        <Circle cx={x} cy={130} r={12} fill={String(food)} />
      </G>
    ))}
    <Path d={SHELF} fill={colors.foreground} />
  </G>
);

export const TimesObject = () => (
  <G stroke={colors.foreground} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={195} cy={127} r={30} fill={colors.background} strokeWidth={5} />
    <Path d="M195 109v18l13 8" fill="none" strokeWidth={4} />
  </G>
);
