import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { COVER, PAPER, RIBBON } from '@/features/diary/constants';
import { colors, rooms } from '@/shared/theme/colors';
import type { DeityName } from '@/shared/ui/characters/cast';
import { DeityFigure } from '@/shared/ui/characters/deity';
import { GRID, WALK } from '@/shared/ui/rooms/geometry';
import { Scene } from '@/shared/ui/rooms/scene';
import { Text } from '@/shared/ui/text';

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

/** The family's house in a frame, leaning away with the wall. */
const FamilyPicture = () => (
  // Low enough to be clear of a long family name.
  <G transform="translate(2 12) scale(0.93)" stroke={colors.foreground} strokeLinejoin="round">
    <Path d="M22 60 50 42 80 69" fill="none" strokeWidth={2} />
    <Circle cx={50} cy={42} r={3} fill={colors.foreground} />
    <Path d="M10 58 90 70V146L10 164Z" fill="#8A5A3A" strokeWidth={3} />
    <Path d="M18 68 82 77V139L18 153Z" fill={colors.lamplight} strokeWidth={0} />
    <Path d="M24 106 50 83 77 108V134L24 145Z" fill={rooms.people.accent} strokeWidth={2.4} />
    <Path
      d="M33 121v-7a5 5.5 0 0 1 10 0.5v6.5ZM57 119v-7a5 5.5 0 0 1 10 0.5v6ZM33 138v-7a5 5.5 0 0 1 10 0v5ZM57 133v-7a5 5.5 0 0 1 10 0v5Z"
      fill={colors.lit}
      strokeWidth={2}
    />
  </G>
);

/** A small table under the window, with the diary on it. */
const DiaryTable = ({ width }: { width: number }) => (
  <Svg width={width} height={(width * 98) / 112} viewBox="0 0 112 98">
    <Path d="M30 56 22 94M84 56 92 94" stroke={colors.foreground} strokeWidth={8} strokeLinecap="round" />
    <Path d="M30 56 22 94M84 56 92 94" stroke="#B9784A" strokeWidth={3.5} strokeLinecap="round" />
    <G stroke={colors.foreground} strokeWidth={2.5} strokeLinejoin="round">
      <Path d="M12 48V53Q12 62 57 62Q102 62 102 53V48Z" fill="#8A5A3A" />
      <Ellipse cx={57} cy={48} rx={45} ry={10} fill="#B9784A" />
      <G transform="translate(8 9) scale(0.88) rotate(-7 52 30)">
        <Path d="M36 6H74Q79 6 79 11V44Q79 49 74 49H36Z" fill={PAPER} />
        <Path d="M34 3H70Q75 3 75 8V41Q75 46 70 46H34Q30 46 30 42V7Q30 3 34 3Z" fill={COVER} />
        <Path d="M37 3V46" strokeWidth={2} />
        <Rect x={45} y={12} width={21} height={13} rx={2} fill={PAPER} strokeWidth={2} />
        <Path d="M49 18.5H62" strokeWidth={2} />
        <Path d="M62 46V57L58.5 53.5 55 57V46" fill={RIBBON} strokeWidth={2} />
      </G>
    </G>
  </Svg>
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
        picture={<FamilyPicture />}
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
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Family"
        accessibilityHint="Opens your family"
        onPress={() => router.push('/family')}
        className="absolute items-center justify-end active:opacity-60"
        style={{ left: 0, top: top + 40 * scale, width: (100 * width) / GRID.width, height: 152 * scale }}
      >
        <View className="rounded-[9px] bg-background px-2.5 py-0.5">
          <Text maxFontSizeMultiplier={1.1} className="font-semibold text-sub text-foreground">
            Family
          </Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Devotion"
        accessibilityHint="Opens your readings and prayers"
        onPress={() => router.push('/devotion')}
        className="absolute items-center justify-end active:opacity-60"
        style={{ left: (width - 150 * scale) / 2, top: top + 96 * scale, width: 150 * scale, height: 78 * scale + 29 }}
      >
        <View className="rounded-[9px] px-2.5 py-0.5" style={{ backgroundColor: rooms.devotion.accent }}>
          <Text maxFontSizeMultiplier={1.1} className="font-semibold text-sub text-foreground">
            Devotion
          </Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="House diary"
        accessibilityHint="Opens today’s page"
        onPress={() => router.push('/diary')}
        className="absolute items-center justify-end active:opacity-60"
        style={{ right: 0, top: top + 138 * scale, width: 112 * scale, height: 98 * scale }}
      >
        <View aria-hidden className="absolute right-0 top-0">
          <DiaryTable width={112 * scale} />
        </View>
        <View className="mb-1 rounded-[9px] bg-background px-2.5 py-0.5">
          <Text maxFontSizeMultiplier={1.1} className="font-semibold text-sub text-foreground">
            Diary
          </Text>
        </View>
      </Pressable>
    </View>
  );
}
