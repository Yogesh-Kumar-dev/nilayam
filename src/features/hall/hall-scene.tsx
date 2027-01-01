import { View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { G, Path } from 'react-native-svg';

import { colors } from '@/shared/theme/colors';
import type { DeityName } from '@/shared/ui/characters/cast';
import { DeityFigure } from '@/shared/ui/characters/deity';
import { GRID, WALK } from '@/shared/ui/rooms/geometry';
import { Scene } from '@/shared/ui/rooms/scene';

const LEAVES = Array.from({ length: 11 }, (_, i) => {
  const x = 120 + i * 15;
  // The string hangs lower in the middle.
  const y = 79 + 5 * (1 - ((x - 195) / 75) ** 2);
  return { d: `M${x} ${y}c4 4 4 9 0 13c-4-4-4-9 0-13Z`, flower: i % 2 === 1 };
});
const GREENS = ['#4E8F3A', '#F59A2B'];

/** A niche in the wall with mango leaves above it and a lamp on each side. */
const Niche = () => (
  <G>
    <Path d="M161 171v-35a34 34 0 0 1 68 0v35Z" fill={colors.lamplight} />
    <Path
      d="M161 171v-35a34 34 0 0 1 68 0v35"
      fill="none"
      stroke={colors.foreground}
      strokeWidth={3}
    />
    {LEAVES.map(({ d, flower }) => (
      <Path key={d} d={d} fill={GREENS[flower ? 1 : 0]} />
    ))}
    <Path d="M110 77Q195 91 280 77" fill="none" stroke="#8A5A12" strokeWidth={2.4} />
    {[136, 254].map((x) => (
      <G key={x}>
        <Path d={`M${x} 142c6 7 5 13 0 14c-5-1-6-7 0-14Z`} fill="#F28A1E" />
        <Path d={`M${x - 11} 157h22c-1 8-5 11-11 11s-10-3-11-11Z`} fill="#B5651D" />
      </G>
    ))}
  </G>
);

type Props = { /** Empty until the house has one. */ name: string; deity: DeityName; width: number; top: number };

/** Where you come in, seen from the front door. */
export function HallScene({ name, deity, width, top }: Props) {
  const time = useSharedValue<number>(WALK.total);
  const scale = Math.min(width / GRID.width, 1.25);
  const figure = 58 * scale;
  return (
    <View className="overflow-hidden bg-background" style={{ height: GRID.height * scale + top }}>
      <Scene
        // Once the house has a name, it says Nilayam itself.
        module={name ? 'Home' : 'Nilayam'}
        names={[name || 'Home']}
        index={0}
        object={<Niche />}
        width={width}
        scale={scale}
        top={top}
        time={time}
        onEnter={() => {}}
      />
      <View
        pointerEvents="none"
        className="absolute"
        style={{ left: (width - figure) / 2, top: top + 171 * scale - (figure * 278) / 248 }}
      >
        <DeityFigure name={deity} width={figure} />
      </View>
    </View>
  );
}
